require("dotenv").config();


const express = require("express");
const session = require("express-session");
const cors = require("cors");
const { Pool } = require("pg");
const path = require("path");

const gerarDashboard = require("./gerar_dados");

const app = express();

/* =====================
   MIDDLEWARES
===================== */
app.use(cors());
app.use(express.json());

app.use(session({
    secret: "segredo_super_forte",
    resave: false,
    saveUninitialized: false
}));

// Arquivos estáticos (frontend)
app.use(express.static(path.join(__dirname, "public")));

/* =====================
   BANCO DE DADOS
===================== */
const pool = new Pool({
    host: "localhost",
    user: "postgres",
    password: "Gabriel@2025",
    database: "tipsja",
    port: 5432
});

/* =====================
   ROTAS
===================== */

// LOGIN
app.post("/login", async (req, res) => {
    const { username, password } = req.body;

    try {
        const result = await pool.query(
            "SELECT * FROM users WHERE username = $1",
            [username]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ erro: "Usuário não encontrado" });
        }

        const user = result.rows[0];

        // senha simples (depois entra bcrypt)
        if (password !== user.password) {
            return res.status(401).json({ erro: "Senha inválida" });
        }

        req.session.user = {
            id: user.id,
            username: user.username,
            role: user.role
        };

        res.json({ status: "Login realizado com sucesso" });

    } catch (err) {
        console.error("Erro login:", err);
        res.status(500).json({ erro: err.message });
    }
});

// VERIFICA SESSÃO
app.get("/me", (req, res) => {
    if (!req.session.user) {
        return res.status(401).end();
    }
    res.json(req.session.user);
});

// CADASTRAR TIP
app.post("/api/tips", async (req, res) => {
    const { data, esporte, mercado, odd, unidade, resultado } = req.body;

    try {
        // Insere a tip
        await pool.query(
            `INSERT INTO tips (data, esporte, mercado, odd, unidade, resultado)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [data, esporte, mercado, odd, unidade, resultado]
        );

        //  ATUALIZA O DASHBOARD (gera public/dados.json)
        await gerarDashboard();

        res.json({ status: "Tip cadastrada com sucesso!" });

    } catch (err) {
        console.error("Erro ao cadastrar tip:", err);
        res.status(500).json({ erro: err.message });
    }
});

app.put("/api/tips/:id", async (req, res) => {
    const { id } = req.params;
    const { data, esporte, mercado, odd, unidade, resultado } = req.body;

    try {
        await pool.query(
            `UPDATE tips
             SET data = $1,
                 esporte = $2,
                 mercado = $3,
                 odd = $4,
                 unidade = $5,
                 resultado = $6
             WHERE id = $7`,
            [data, esporte, mercado, odd, unidade, resultado, id]
        );

        // Atualiza dashboard após edição
        await gerarDashboard();

        res.json({ status: "Tip atualizada com sucesso" });

    } catch (err) {
        console.error("Erro ao editar tip:", err);
        res.status(500).json({ erro: err.message });
    }
});

app.delete("/api/tips/:id", async (req, res) => {
    const { id } = req.params;

    try {
        await pool.query(
            "DELETE FROM tips WHERE id = $1",
            [id]
        );

        // Atualiza dashboard após exclusão
        await gerarDashboard();

        res.json({ status: "Tip excluída com sucesso" });

    } catch (err) {
        console.error("Erro ao excluir tip:", err);
        res.status(500).json({ erro: err.message });
    }
});

app.get("/api/tips/:id", async (req, res) => {
    const { id } = req.params;

    const result = await pool.query(
        "SELECT * FROM tips WHERE id = $1",
        [id]
    );

    res.json(result.rows[0]);
});

app.get("/api/tips", async (req, res) => {
    const result = await pool.query(
        "SELECT * FROM tips ORDER BY data DESC"
    );
    res.json(result.rows);
});

app.get("/api/tips/:id", async (req, res) => {
    const { id } = req.params;

    const result = await pool.query(
        "SELECT * FROM tips WHERE id = $1",
        [id]
    );

    res.json(result.rows[0]);
});




/* =====================
   START SERVER
===================== */
app.listen(3000, () => {
    console.log("Servidor rodando em http://localhost:3000");
});
