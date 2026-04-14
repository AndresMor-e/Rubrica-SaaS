const express = require("express");
const cors = require("cors");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ─── SUPABASE ───────────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL,     // ej: https://xxxx.supabase.co
  process.env.SUPABASE_KEY      // anon key o service role key
);

// ─── MODELO 1: usuarios ──────────────────────────────────
// Tabla en Supabase:
//   id         uuid  PRIMARY KEY DEFAULT gen_random_uuid()
//   username   text  UNIQUE NOT NULL
//   password   text  NOT NULL
//   created_at timestamptz DEFAULT now()

// ─── MODELO 2: mensajes ──────────────────────────────────
// Tabla en Supabase:
//   id         uuid  PRIMARY KEY DEFAULT gen_random_uuid()
//   de         text  NOT NULL
//   para       text  (NULL = chat global)
//   mensaje    text  NOT NULL
//   created_at timestamptz DEFAULT now()


// ─── ENDPOINT 1: REGISTRO ───────────────────────────────
app.post("/registro", async (req, res) => {
  const { username, password } = req.body;

  const { data, error } = await supabase
    .from("usuarios")
    .insert([{ username, password }]);

  if (error) return res.status(500).json({ error: "Usuario ya existe" });
  res.json({ ok: true });
});


// ─── ENDPOINT 2: LOGIN ──────────────────────────────────
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  const { data, error } = await supabase
    .from("usuarios")
    .select("username")
    .eq("username", username)
    .eq("password", password)
    .single();

  if (error || !data) return res.status(401).json({ error: "Credenciales incorrectas" });
  res.json({ ok: true, username: data.username });
});


// ─── ENDPOINT 3: OBTENER USUARIOS ───────────────────────
app.get("/usuarios", async (req, res) => {
  const { data, error } = await supabase
    .from("usuarios")
    .select("username")
    .order("username");

  if (error) return res.status(500).json({ error });
  res.json(data);
});


// ─── ENDPOINT 4: OBTENER MENSAJES ───────────────────────
app.get("/mensajes/:usuario", async (req, res) => {
  const usuario = req.params.usuario;

  const { data, error } = await supabase
    .from("mensajes")
    .select("*")
    .or(`para.is.null,para.eq.${usuario},de.eq.${usuario}`)
    .order("created_at", { ascending: true });

  if (error) return res.status(500).json({ error });
  res.json(data);
});


// ─── ENDPOINT 5: ENVIAR MENSAJE ─────────────────────────
app.post("/mensaje", async (req, res) => {
  const { de, para, mensaje } = req.body;

  const { data, error } = await supabase
    .from("mensajes")
    .insert([{ de, para: para || null, mensaje }])
    .select()
    .single();

  if (error) return res.status(500).json({ error });
  res.json(data);
});


// ─── SERVIDOR ───────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor en puerto ${PORT}`));
