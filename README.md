# 📡 Calculadora de Perda do Enlace – COP Rede

Ferramenta web para análise e cálculo de perda de potência óptica em enlaces de fibra óptica, desenvolvida para uso operacional da equipe **COP Rede Claro**.

> Baseado no **Treinamento 1 – Ponto COP Rede Nº 11**

---

## ✨ Funcionalidades

- **Cálculo de Perda por km** — divide a perda total OTDR pela distância do enlace
- **Potência Nominal do Node (PN)** — fórmula: `TX HUB − PT − 1 dB`
- **Variação de Potência** — compara potência medida no node com o PN esperado
- **Entrada em metros (OTDR)** — cola diretamente o valor do OTDR sem converter
- **Conversão VDC → dBm** — interpolação linear sobre a tabela de referência
- **Evento OTDR pontual** — analisa atenuação em distância específica (emenda/conector)
- **Diagnóstico visual** — status em 4 níveis: Ideal · Alerta · Intermitente · Crítico
- **Diagrama do enlace** — representação gráfica HUB → Fibra → Node com os valores calculados
- **Totalmente offline** — sem dependências externas além de Google Fonts

---

## 🖥️ Como usar

1. Abra o arquivo `index.html` diretamente no navegador (não precisa de servidor)
2. Preencha os campos em sequência:
   - **TX HUB** — potência transmitida pelo transmissor óptico do HUB (dBm)
   - **Distância** — em metros (padrão, colar do OTDR) ou km
   - **Perda Total (PT)** — valor total de perda reportado pelo OTDR (dB)
   - **Evento OTDR** *(opcional)* — atenuação pontual + distância do evento
   - **Potência no Node** — medida em dBm ou VDC (mV)
3. Clique em **Calcular Enlace** para ver o diagnóstico completo

---

## 📁 Estrutura

```
coprede-calculadora/
├── index.html   # Estrutura e marcação da interface
├── style.css    # Design system (dark mode, tokens, responsivo)
└── app.js       # Lógica de cálculo, conversão VDC e renderização
```

---

## 🎨 Stack

- **HTML5** + **Vanilla CSS** + **JavaScript (ES2020)**
- Fontes: [Inter](https://fonts.google.com/specimen/Inter) + [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) via Google Fonts
- Zero dependências de framework ou biblioteca

---

## 📐 Referências técnicas

| Métrica | Normal | Alerta | Intermitente | Crítico |
|---|---|---|---|---|
| Perda por km | ≤ 0,4 dB/km | ≤ 0,6 dB/km | ≤ 0,9 dB/km | > 0,9 dB/km |
| Variação PN vs Medido | ≤ 0,8 dB | ≤ 1,5 dB | ≤ 2,5 dB | > 2,5 dB |
| Evento OTDR (emenda) | ≤ 0,3 dB | ≤ 0,5 dB | — | > 0,5 dB |

---

## 👨‍💻 Desenvolvimento

COP Rede – Claro  
Uso interno operacional — Gestão de Incidentes de Fibra Óptica