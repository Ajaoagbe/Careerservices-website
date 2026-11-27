/*
 * Backend adapter: provides window.claude.use(name), the API index.html was written
 * against, on top of Firebase (Auth + Firestore + Storage) and the browser.
 *   db        -> Firestore (compat SDK; doc/collection/onSnapshot/orderBy/limit)
 *   user      -> Google sign-in; canEdit() = email listed in the `staff` collection
 *   assets    -> Firebase Storage upload (volunteer CVs)
 *   downloads -> browser file download
 */
(function () {
  const V = '10.12.2';
  const cfg = window.FIREBASE_CONFIG || {};
  const enabled = !!(cfg.apiKey && cfg.projectId);
  const domain = (window.ALLOWED_EMAIL_DOMAIN || '').toLowerCase();

  const loadScript = src => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
  });

  let ready = null;
  function init() {
    if (!enabled) return Promise.resolve(null);
    if (ready) return ready;
    ready = (async () => {
      const base = `https://www.gstatic.com/firebasejs/${V}/`;
      await loadScript(base + 'firebase-app-compat.js');
      await Promise.all(['auth', 'firestore', 'storage'].map(m => loadScript(base + `firebase-${m}-compat.js`)));
      firebase.initializeApp(cfg);
      const auth = firebase.auth();
      // Wait for the saved session (if any) before the page asks who is signed in.
      await new Promise(res => { const off = auth.onAuthStateChanged(() => { off(); res(); }); });
      setupAuthButton(auth);
      // Reload when the user signs in or out so staff screens and saved data refresh.
      let first = true;
      auth.onAuthStateChanged(() => { if (first) { first = false; return; } location.reload(); });
      return firebase;
    })().catch(e => { console.error('Firebase failed to load', e); return null; });
    return ready;
  }

  function allowed(u) {
    return !!u && (!domain || (u.email || '').toLowerCase().endsWith('@' + domain));
  }

  async function signIn() {
    const fb = await init(); if (!fb) return null;
    const p = new fb.auth.GoogleAuthProvider();
    if (domain) p.setCustomParameters({ hd: domain, prompt: 'select_account' });
    try {
      const { user } = await fb.auth().signInWithPopup(p);
      if (!allowed(user)) {
        await fb.auth().signOut();
        alert('Please sign in with your @' + domain + ' account.');
        return null;
      }
      return user;
    } catch (e) { console.warn(e); return null; }
  }

  function setupAuthButton(auth) {
    const b = document.getElementById('authbtn'); if (!b) return;
    const paint = () => {
      const u = auth.currentUser;
      b.hidden = false;
      b.textContent = u ? 'Sign out' : 'Sign in';
      b.title = u ? 'Signed in as ' + (u.email || '') : 'Sign in with your AUN Google account';
    };
    paint(); auth.onAuthStateChanged(paint);
    b.addEventListener('click', () => auth.currentUser ? auth.signOut() : signIn());
  }

  const hex32 = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');

  const caps = {
    async db() { const fb = await init(); return fb ? fb.firestore() : null; },

    async user() {
      const fb = await init(); if (!fb) return null;
      const auth = fb.auth();
      return {
        async id() {
          let u = auth.currentUser;
          if (!allowed(u)) u = await signIn();
          return u ? u.uid : null;
        },
        async canEdit() {
          const u = auth.currentUser; if (!allowed(u) || !u.email) return false;
          try { return (await fb.firestore().doc('staff/' + u.email.toLowerCase()).get()).exists; }
          catch (_) { return false; }
        }
      };
    },

    async assets() {
      const fb = await init(); if (!fb) return null;
      return {
        async upload(file, opts) {
          const u = fb.auth().currentUser; if (!u) throw { code: 'unauthenticated' };
          const id = hex32();
          const ref = fb.storage().ref(`cvs/${u.uid}/${id}.pdf`);
          await ref.put(file, { contentType: (opts && opts.type) || file.type || 'application/pdf' });
          return { id, sizeBytes: file.size, url: await ref.getDownloadURL() };
        }
      };
    },

    async downloads() {
      return {
        async save({ filename, data }) {
          const blob = data instanceof Blob ? data : new Blob([data]);
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = filename;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }
      };
    }
  };

  window.claude = { use: async name => (caps[name] ? caps[name]() : null) };
})();
