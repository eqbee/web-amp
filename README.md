# Web Amp

[![CI](https://github.com/eqbee/web-amp/actions/workflows/ci.yaml/badge.svg?branch=main)](https://github.com/eqbee/web-amp/actions/workflows/ci.yaml)

**Plug in. Dial in your tone. Play.**

Web Amp is a free, browser-based guitar amplifier simulator powered by Neural Amp Modeler (NAM) and the Web Audio API. Connect your guitar through an audio interface, select an amplifier, and start playing without installing dedicated software.

No guitar or audio interface? Try the built-in demo mode to explore the amplifiers and controls.

**[Launch Web Amp](https://eqbee.github.io/web-amp/)**

<table width="100%">
  <tr>
    <td width="50%" valign="top" align="center">
      <img src="docs/screenshots/demo-mode.png" width="80%" alt="Web Amp in demo mode">
      <br><strong>Demo Mode:</strong> Explore amplifier tones without additional hardware.
    </td>
    <td width="50%" valign="top" align="center">
      <img src="docs/screenshots/live-input.png" width="80%" alt="Web Amp using live audio input">
      <br><strong>Live Input Mode:</strong> Play through a connected audio interface.
    </td>
  </tr>
</table>

## About

Web Amp was created to make digital guitar amplification more accessible. While neural amplifier modeling provides an impressive level of realism, getting started can involve installing software, configuring plugins, finding amplifier captures, and managing signal chains.

Web Amp takes a different approach: a curated selection of amplifiers, automatic cabinet pairing, straightforward controls, and minimal setup.

The goal is to spend less time configuring software and more time playing guitar.

The project also provided an opportunity to explore React and the Web Audio API while applying established software engineering and architectural practices to a new technical domain.

## Features

- **Neural amplifier modeling:** Five curated amplifier models powered by Neural Amp Modeler and WebAssembly.
- **Cabinet simulation:** Impulse response processing with automatic amplifier and cabinet pairing.
- **Clean mode:** Bypass amplifier and cabinet modeling.
- **Three-band equalizer:** Independent bass, midrange, and treble controls.
- **Live guitar input:** Real-time audio processing through a connected audio interface.
- **Demo mode:** A built-in looping guitar recording for exploring amplifier tones without additional hardware.
- **Audio device selection:** Configurable input and output devices, subject to browser support.
- **Gain controls:** Independent input gain, output volume, and mute.
- **Signal protection:** Guitar-specific frequency filtering and output limiting.
- **Responsive interface:** Lightweight controls with light and dark themes.
- **Client-side processing:** All audio processing takes place locally in the browser.

## Getting Started

### Playing Guitar

1. Connect your guitar to your computer or mobile device using a compatible audio interface.
2. Open [Web Amp](https://eqbee.github.io/web-amp/).
3. Grant audio input permissions when prompted.
4. Select your input and output devices, where supported.
5. Click **Capture** to begin processing live audio.
6. Select an amplifier and adjust the gain and equalization controls to your preference.

Headphones or speakers connected directly to your audio interface are recommended to minimize latency. On mobile, select the interface for both input and output when the browser exposes those choices; the phone's audio routing may otherwise add delay. Start with a low output volume and increase it gradually.

### Demo Mode

1. Enable **Demo mode**.
2. Click **Play** to start the looping guitar recording.
3. Experiment with different amplifiers, gain levels, and EQ settings.

No audio interface or microphone permission is required for demo playback.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| React | User interface and component architecture |
| TypeScript | Application logic and type safety |
| Vite | Development server and production builds |
| Web Audio API | Real-time audio processing and signal routing |
| Neural Amp Modeler WASM | Neural amplifier modeling |
| Tailwind CSS | Responsive layout and styling |
| shadcn/ui | Reusable UI components |
| GitHub Actions | Continuous integration and deployment |
| GitHub Pages | Application hosting |

## Architecture

Web Amp separates its React presentation layer from a framework-independent TypeScript audio engine.

React components manage user interaction and presentation, while the audio engine manages audio sources, signal processing, amplifier models, cabinet impulse responses, and audio device routing.

This separation keeps audio processing logic independent of the UI framework and supports future expansion of the signal chain.

### Audio Engine

| Component | Responsibility |
| --- | --- |
| `AudioEngine` | Audio context lifecycle and public engine interface |
| `AudioSource` | Live audio capture and demo playback |
| `AudioSignalChain` | Audio graph construction and signal routing |
| `AudioAmplifier` | Amplifier and cabinet coordination |
| `AudioNamEngine` | Neural amplifier initialization and model loading |
| `AudioAmpCabinet` | Cabinet impulse response loading and convolution |
| `AudioEqualization` | Equalizer configuration and parameter updates |
| `AudioVolume` | Gain conversion and volume adjustments |

### Signal Chain

```text
Live Input / Demo Audio
          |
      Input Gain
          |
   High-Pass Filter
          |
    NAM Amplifier
          |
      3-Band EQ
          |
  Cabinet Convolution
          |
    Low-Pass Filter
          |
      Output Gain
          |
    Safety Limiter
          |
     Audio Output
```

Amplifier modeling is performed using Neural Amp Modeler through WebAssembly. Cabinet simulation uses the native Web Audio API `ConvolverNode`, with an impulse response automatically selected for each amplifier.

Gain and equalization adjustments use audio parameter smoothing to reduce audible artifacts during real-time adjustments.

The audio engine is initialized on demand, and browser capabilities are detected to determine available audio device controls.

## Local Development

### Prerequisites

- Node.js 22
- npm

### Installation

```bash
git clone https://github.com/eqbee/web-amp.git
cd web-amp
npm ci --legacy-peer-deps
```

The `--legacy-peer-deps` flag accommodates the React peer dependency declared by the Neural Amp Modeler package. Web Amp uses its framework-independent audio engine rather than its React components.

### Available Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and generate a production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit test suite once |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:coverage` | Run unit tests and generate terminal and HTML coverage reports |
| `npm run preview` | Preview the production build locally |

## Continuous Integration and Deployment

GitHub Actions automates the project's build validation, code review, and deployment workflows.

- Pull requests are validated through linting and production builds.
- A Gemini-powered workflow provides automated pull request reviews.
- Changes to the `main` branch are automatically deployed to GitHub Pages.
- Deployments can also be triggered manually.

A reusable pull request review skill supports consistent manual and automated code reviews.

## Browser Compatibility

Web Amp relies on modern browser audio capabilities, including the Web Audio API, AudioWorklet, WebAssembly, and MediaDevices APIs. Live capture requests the lowest available input latency and the audio engine uses the Web Audio `interactive` latency hint. Browsers and operating systems may ignore these hints. While capturing, Web Amp displays browser-reported capture, graph, and output latency estimates; these are not an end-to-end measurement and do not include all USB interface or device latency.

Development and testing have primarily been conducted using Chrome on macOS and Android.

Audio device availability, output device selection, and real-time processing latency may vary depending on the browser, operating system, and connected hardware.

Live audio capture requires a secure context (HTTPS or localhost) and user-granted audio input permissions.

## Roadmap

Web Amp is intentionally focused on providing a straightforward guitar playing experience. Planned enhancements include:

- Custom NAM amplifier model imports.
- Independent cabinet selection and custom impulse response imports.
- Effects and configurable pedalboards.
- User-defined presets.
- Guitar tuner.
- Seven-band equalizer.
- Expanded automated test coverage.
- Broader browser and device compatibility.

See [GitHub Issues](https://github.com/eqbee/web-amp/issues) for bug reports, feature requests, and development progress.

## AI-Assisted Development

The application's architecture was designed and its implementation written by hand. AI tools were intentionally used to support research, learning, and code quality rather than generate application code.

GitHub Copilot was used for initial repository setup, documentation research, technical discussions, and exploring best practices for React and the Web Audio API.

AI tools were also used to assist with unit test development, with test strategy, coverage decisions, and review performed manually.

A reusable PR review skill was also developed with AI assistance to support both manual and automated code reviews, including a Gemini-powered GitHub Actions workflow.

## Acknowledgments

Web Amp is built on the work of the open-source software and guitar modeling communities.

- [Neural Amp Modeler](https://www.neuralampmodeler.com/) for neural amplifier modeling technology.
- [Neural Amp Modeler WASM](https://www.npmjs.com/package/neural-amp-modeler-wasm) for browser-based amplifier modeling.
- [TONE3000](https://www.tone3000.com/) and its community of amplifier capture creators.
- [Freesound](https://freesound.org/) and its community of audio contributors.

## Third-Party Assets

The bundled amplifier models, cabinet impulse responses, and demo recording are distributed under their respective Creative Commons licenses.

Complete asset attribution, source links, creator information, and licensing details are available in [THIRD_PARTY_ASSETS.md](THIRD_PARTY_ASSETS.md).

## License

The Web Amp application source code is licensed under the [MIT License](LICENSE).

Third-party assets and dependencies retain their respective licenses.
