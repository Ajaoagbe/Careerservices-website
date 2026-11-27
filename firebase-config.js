/*
 * Firebase settings for the AUN Career Services site.
 * Fill these in from Firebase console > Project settings > Your apps > Web app.
 * These values are not secrets; access is controlled by firestore.rules and storage.rules.
 * Leave apiKey empty and the site still works read-only (catalog, letter preview,
 * resume builder), with saving and staff pages turned off.
 */
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

/* Only allow sign-in from this email domain. Set to "" to allow any Google account. */
window.ALLOWED_EMAIL_DOMAIN = "aun.edu.ng";
