const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

// Conexão com o banco
const pool = new Pool({
    host: "localhost",
    user: "postgres",
    password: "Gabriel@2025",
    database: "tipsja",
    port: 5432
});

// Caminho correto do arquivo usado pelo dashboard
const arquivo = path.join(__dirname, "public", "dados.json");

async function gerarDashboard() {
    // KPIs principais
    const res = await pool.query(`
        SELECT
            COUNT(*)::int AS entradas,
            SUM(CASE WHEN resultado = 'win' THEN 1 ELSE 0 END)::int AS vitorias,
            SUM(CASE WHEN resultado = 'loss' THEN 1 ELSE 0 END)::int AS derrotas,
            ROUND(AVG(odd), 2) AS odd_media,
            ROUND(SUM(
                CASE
                    WHEN resultado = 'win' THEN (odd - 1) * unidade
                    ELSE -unidade
                END
            ), 2) AS unidades
        FROM tips
    `);

    const r = res.rows[0];

    // Curva de lucro acumulado
    const curva = await pool.query(`
        SELECT
            data,
            ROUND(SUM(
                CASE
                    WHEN resultado = 'win' THEN (odd - 1) * unidade
                    ELSE -unidade
                END
            ) OVER (ORDER BY data), 2) AS acumulado
        FROM tips
        ORDER BY data
    `);

    // Estrutura final consumida pelo dashboard.js
    const dados = {
        kpis: {
            roi: r.entradas
                ? ((r.unidades / r.entradas) * 100).toFixed(2)
                : 0,
            winrate: r.entradas
                ? ((r.vitorias / r.entradas) * 100).toFixed(2)
                : 0,
            unidades: r.unidades
        },
        resumo: {
            entradas: r.entradas,
            vitorias: r.vitorias,
            derrotas: r.derrotas,
            odd_media: r.odd_media
        },
        lucro_unidades: curva.rows.map(l => ({
            dia: l.data,
            valor: l.acumulado
        })),
        atualizado_em: new Date().toLocaleString()
    };

    // Grava exatamente onde o frontend lê
    fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2));
}

module.exports = gerarDashboard;
