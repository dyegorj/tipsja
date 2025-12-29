let lucroChart = null;
let acertosChart = null;

async function carregarDashboard() {
    try {
        const response = await fetch("dados.json?cache=" + Date.now());

        if (!response.ok) {
            throw new Error("Não foi possível carregar dados.json");
        }

        const dados = await response.json();

        if (!dados || !dados.kpis) {
            throw new Error("dados.json inválido ou vazio");
        }

        // KPIs
        document.getElementById("roi").innerText = `+${dados.kpis.roi}%`;
        document.getElementById("winrate").innerText = `${dados.kpis.winrate}%`;
        document.getElementById("unidades").innerText = `+${dados.kpis.unidades}u`;

        // Resumo
        document.getElementById("entradas").innerText = dados.resumo.entradas;
        document.getElementById("vitorias").innerText = dados.resumo.vitorias;
        document.getElementById("derrotas").innerText = dados.resumo.derrotas;
        document.getElementById("oddmedia").innerText = dados.resumo.odd_media;

        // ----- GRÁFICO DE LUCRO -----
        const ctxLucro = document.getElementById("lucroChart");
        if (ctxLucro) {
            const labels = dados.lucro_unidades.map(d => d.dia);
            const valores = dados.lucro_unidades.map(d => d.valor);

            if (lucroChart) lucroChart.destroy();

            lucroChart = new Chart(ctxLucro, {
                type: "line",
                data: {
                    labels,
                    datasets: [{
                        label: "Unidades",
                        data: valores,
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    plugins: { legend: { display: false } }
                }
            });
        }

        // ----- GRÁFICO DE ACERTOS -----
        const ctxAcertos = document.getElementById("acertosChart");
        if (ctxAcertos) {
            if (acertosChart) acertosChart.destroy();

            acertosChart = new Chart(ctxAcertos, {
                type: "doughnut",
                data: {
                    labels: ["Vitórias", "Derrotas"],
                    datasets: [{
                        data: [dados.resumo.vitorias, dados.resumo.derrotas]
                    }]
                }
            });
        }

        console.log("Dashboard atualizado:", dados.atualizado_em);

    } catch (err) {
        console.error("Erro ao carregar dashboard:", err.message);
    }
}

// primeira carga
carregarDashboard();

// atualização automática a cada 15 segundos
setInterval(carregarDashboard, 15000);
