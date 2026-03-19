# ⚽ Kinetic Stadium

App de scoreboard para matraquilhos com ranking ELO, histórico de jogos e leaderboard — baseada no design "Kinetic Stadium" do Figma.

---

## Funcionalidades

- **Scoreboard ao vivo** — timer, pontuação para 2 equipas com botões + e −
- **Match Summary** — ecrã de vitória/derrota com estatísticas do jogo
- **Histórico** — lista de todos os jogos passados com data, duração e golos
- **Leaderboard ELO** — ranking dos jogadores com sistema ELO (K=32, base 1200)
- **Ranking por tier** — Bronze, Silver, Gold, Platinum, Diamond, Legend
- **Definições** — pontuação máxima configurável, gestão de jogadores, apagar dados

---

## Stack Técnico

| Tecnologia | Versão |
|---|---|
| Expo SDK | 51 |
| React Native | 0.74 |
| React Navigation | 6 |
| AsyncStorage | local |
| Expo Haptics | feedback tátil |

---

## Instalação Local (Desenvolvimento)

### Pré-requisitos
- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Conta [Expo](https://expo.dev) (gratuita)

### Passos

```bash
cd KineticStadium
npm install
npx expo start
```

Depois podes abrir no teu iPhone com a app **Expo Go** (escanear QR code).

---

## Build para TestFlight (iOS)

### 1. Instala o EAS CLI

```bash
npm install -g eas-cli
eas login
```

### 2. Configura o `eas.json`

Edita o ficheiro `eas.json` e preenche:
- `appleId` — o teu Apple ID
- `ascAppId` — App ID no App Store Connect (cria a app em [appstoreconnect.apple.com](https://appstoreconnect.apple.com))
- `appleTeamId` — o teu Team ID da Apple Developer Account

### 3. Configura o `app.json`

Garante que o `bundleIdentifier` é único (ex: `ie.paddylabs.kineticstadium`).

### 4. Faz o build

```bash
# Build de preview (para TestFlight)
eas build --platform ios --profile preview

# Ou build de produção
eas build --platform ios --profile production
```

O EAS vai guiar-te pelo processo de assinatura (certificados e provisioning profiles são geridos automaticamente).

### 5. Submete para o TestFlight

```bash
eas submit --platform ios
```

Ou faz upload manual do `.ipa` em [appstoreconnect.apple.com](https://appstoreconnect.apple.com).

### 6. Convida os testers

No App Store Connect → TestFlight → adiciona os emails da equipa como Internal Testers.

---

## Build para Android

```bash
eas build --platform android --profile preview
```

Gera um `.apk` ou `.aab` que podes distribuir diretamente.

---

## Estrutura do Projeto

```
KineticStadium/
├── App.js                    # Entry point
├── app.json                  # Configuração Expo
├── eas.json                  # Configuração EAS Build
├── package.json
├── babel.config.js
├── assets/                   # Ícones e splash screen
└── src/
    ├── navigation/
    │   └── AppNavigator.js   # Bottom tabs + Stack navigation
    ├── screens/
    │   ├── GameScreen.js     # Scoreboard ao vivo
    │   ├── GameSummaryScreen.js  # Resultado do jogo
    │   ├── LeaderboardScreen.js  # Ranking ELO
    │   ├── HistoryScreen.js  # Histórico de jogos
    │   └── SettingsScreen.js # Definições
    ├── storage/
    │   └── storage.js        # AsyncStorage helpers
    ├── utils/
    │   └── elo.js            # Sistema ELO
    └── theme/
        └── colors.js         # Paleta de cores
```

---

## Sistema ELO

- **Rating inicial:** 1200
- **K-Factor:** 32
- **Cálculo 2v2:** média dos ratings de cada equipa para determinar expected score

| Rating | Tier |
|---|---|
| < 1150 | Bronze |
| 1150–1249 | Silver |
| 1250–1349 | Gold |
| 1350–1449 | Platinum |
| 1450–1599 | Diamond |
| 1600+ | Legend |

---

## Adicionar Assets (Ícone e Splash)

Para um build completo, adiciona à pasta `assets/`:
- `icon.png` — 1024×1024px
- `splash.png` — 1284×2778px (fundo `#0A0E13`)
- `adaptive-icon.png` — 1024×1024px (Android)
- `favicon.png` — 32×32px

---

## Contacto

Desenvolvido para **Paddy Labs** · alexandre@paddylabs.ie
