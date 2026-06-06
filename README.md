![VromeTTS Banner](./assests/banner.png)

<div align="center">

### [vrometts.vercel.app](https://vrometts.vercel.app/)

</div>

# 🎙️ VromeTTS - Advanced Text-to-Speech Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.2.7-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.4-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![GitHub](https://img.shields.io/badge/GitHub-aryanshrai03%2Fvrometts-181717?style=flat-square&logo=github)](https://github.com/aryanshrai03/vrometts)

> 🚀 A cutting-edge, full-featured text-to-speech application with ambient soundscapes, real-time waveform visualization, and multi-format audio recording capabilities.

## ✨ Features

- 🎵 **Advanced Text-to-Speech** - Multiple voices with adjustable rate, pitch, and volume
- 🎧 **Ambient Soundscapes** - Immersive background ambience with independent volume control
- 📊 **Real-time Waveform** - Visual representation of audio playback
- 🎬 **Multi-Format Recording** - Export as WAV, MP3, WebM, MP4, or MKV
- 📜 **History Management** - Keep track of previous speech sessions
- 🌙 **Dark/Light Theme** - Comfortable viewing in any lighting condition
- ⚡ **Smooth Controls** - Play, pause, resume, and stop functionality
- 🎨 **Beautiful UI** - Modern design with animated background orbs

## 🛠️ Tech Stack

- **Frontend Framework**: Next.js 16.2.7 with App Router
- **UI Library**: React 19.2.4 with TypeScript
- **Styling**: Tailwind CSS 4 + PostCSS
- **Audio Processing**: Web Audio API
- **Code Quality**: ESLint + TypeScript

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm, yarn, pnpm, or bun

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/aryanshrai03/vrometts.git
   cd vrometts
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   # or
   bun install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   # or
   bun dev
   ```

4. **Open in browser**
   Navigate to [http://localhost:3000](http://localhost:3000) and start converting text to speech!

## 🚀 Usage

### Basic Text-to-Speech
1. Enter your text in the input field
2. Select a voice from the available options
3. Adjust rate, pitch, and volume to your preference
4. Click speak to generate audio

### Add Ambient Soundscapes
- Select from various ambience types using the ambient controls
- Adjust the ambient volume independently
- Enhance your listening experience

### Record Audio
1. Speak the text
2. Select your desired output format
3. Click record to capture the audio
4. Download the file in your preferred format

### View History
- All previous sessions are automatically saved
- Click on any history item to replay or re-record

## 📁 Project Structure

```
vrometts/
├── app/
│   ├── components/          # React components
│   │   ├── BackgroundOrbs.tsx
│   │   └── Waveform.tsx
│   ├── hooks/              # Custom React hooks
│   │   ├── useAmbientSynth.ts
│   │   └── useSpeechSynthesis.ts
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── assests/
│   └── banner.png
├── public/                 # Static files
├── package.json
├── tsconfig.json
├── next.config.ts
└── README.md
```

## 🔧 Available Scripts

```bash
# Development
npm run dev              # Start dev server

# Production
npm run build            # Build for production
npm start                # Start production server

# Code Quality
npm run lint             # Run ESLint
```

## 🎯 Roadmap

- [ ] Cloud storage integration
- [ ] Voice training and custom voices
- [ ] Advanced audio effects
- [ ] API endpoint for external integrations
- [ ] Mobile app support
- [ ] Batch processing

## 📖 Learn More

- [Next.js Documentation](https://nextjs.org/docs) - Learn about Next.js features
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) - Master audio processing
- [Speech Synthesis API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) - TTS documentation
- [React Documentation](https://react.dev) - React concepts and patterns

## 🚀 Deployment

### Deploy on Vercel (Recommended)

The easiest way to deploy VromeTTS is using [Vercel](https://vercel.com/new):

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Vercel will automatically detect Next.js and configure the build
4. Your app will be live!

[Deploy Now →](https://vercel.com/new)

### Other Deployment Options

- **Netlify**: Full Next.js support with serverless functions
- **Docker**: Containerize and deploy anywhere
- **Self-hosted**: Deploy on your own server with Node.js

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [GitHub repository](https://github.com/aryanshrai03/vrometts).

## ⭐ Show Your Support

If you like this project, please give it a star on GitHub! ⭐

---

<div align="center">

**[Visit Repository](https://github.com/aryanshrai03/vrometts)** • **[Report Issues](https://github.com/aryanshrai03/vrometts/issues)** • **[Star us!](https://github.com/aryanshrai03/vrometts)**

</div>
