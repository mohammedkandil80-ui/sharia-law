/* إعدادات Firebase للويب — تُملأ من Firebase Console:
   Project settings → General → Your apps → Web app (</>)
   ومهم كمان: Authentication → Settings → Authorized domains
   لازم يتضاف فيها: mohammedkandil80-ui.github.io
   ملاحظة: المفاتيح دي عامة بطبيعتها (بتتشاف في أي موقع Firebase)، والحماية بتيجي من قواعد Firestore. */
window.MK_FIREBASE_CONFIG = {
  apiKey: "PUT_WEB_API_KEY",
  authDomain: "PUT_PROJECT_ID.firebaseapp.com",
  projectId: "PUT_PROJECT_ID",
  storageBucket: "PUT_PROJECT_ID.appspot.com",
  messagingSenderId: "PUT_SENDER_ID",
  appId: "PUT_WEB_APP_ID"
};
