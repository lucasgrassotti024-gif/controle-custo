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

  if (!window.firebase) {
    console.error("[Firebase] SDK não carregado");
    return;
  }

  try {
    console.log("[Firebase] Iniciando...");

    const app = window.firebase.initializeApp(firebaseConfig);

    // Compat SDK
    const db = window.firebase.firestore();

    window.FirebaseApp = app;
    window.FirebaseDB = db;

    console.log("[Firebase] Inicializado com sucesso");
    console.log("[Firebase] Project:", firebaseConfig.projectId);
    console.log("[Firebase] DB:", db);

    // TESTE DE ESCRITA
    db.collection("teste")
      .doc("conexao")
      .set({
        mensagem: "funcionou",
        data: new Date().toISOString()
      })
      .then(() => {
        console.log("[Firebase] TESTE OK - Documento criado");
      })
      .catch((err) => {
        console.error("[Firebase] TESTE ERRO:", err);
      });

  } catch (error) {
    console.error("[Firebase] Erro ao inicializar:", error);
  }
})();