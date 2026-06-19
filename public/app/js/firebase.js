/* Firebase Initialization for Savor */
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBHSYtaac8E4c8m0nQFNMh7oJKR6Vb3Aik",
    authDomain: "controle-custo-4696f.firebaseapp.com",
    projectId: "controle-custo-4696f",
    storageBucket: "controle-custo-4696f.firebasestorage.app",
    messagingSenderId: "320428769197",
    appId: "1:320428769197:web:5b02b8863a37663cc22b24",
    measurementId: "G-QM7S7HHXDT"
  };

  // Initialize Firebase
  if (!window.firebase) {
    console.error("[Firebase] Error: Firebase SDK not loaded. Make sure to include Firebase SDK scripts in index.html");
    return;
  }

  try {
    const app = window.firebase.initializeApp(firebaseConfig);
    const db = window.firebase.getFirestore(app);

    window.FirebaseApp = app;
    window.FirebaseDB = db;

    console.log("[Firebase] Initialized successfully");
    console.log("[Firebase] Project ID:", firebaseConfig.projectId);
    console.log("[Firebase] Firestore connected");
  } catch (error) {
    console.error("[Firebase] Error initializing:", error);
  }
})();
