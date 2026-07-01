/* ==========================================================================
   COSMOS: AN INTERACTIVE SPACE ODYSSEY - INTERACTION & AUDIO ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // ==========================================================================
  // 1. STARFIELD CANVAS SYSTEM
  // ==========================================================================
  class CanvasStarfield {
    constructor() {
      this.canvas = document.getElementById('starfield');
      this.ctx = this.canvas.getContext('2d');
      this.stars = [];
      this.numStars = 220;
      this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
      
      this.init();
      this.animate();
      
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('mousemove', (e) => this.onMouseMove(e));
      window.addEventListener('mouseleave', () => this.onMouseLeave());
    }
    
    init() {
      this.resize();
      this.stars = [];
      for (let i = 0; i < this.numStars; i++) {
        this.stars.push({
          x: Math.random() * this.canvas.width,
          y: Math.random() * this.canvas.height,
          size: Math.random() * 2 + 0.5,
          speedX: (Math.random() - 0.5) * 0.05,
          speedY: (Math.random() - 0.5) * 0.05,
          brightness: Math.random(),
          brightnessSpeed: 0.005 + Math.random() * 0.015,
          color: this.getRandomStarColor(),
          depth: Math.random() * 1.5 + 0.5 // Depth multiplier for parallax
        });
      }
    }
    
    getRandomStarColor() {
      const colors = [
        'rgba(255, 255, 255, ',
        'rgba(0, 242, 254, ',  // Cyan star
        'rgba(255, 0, 127, ',  // Pink star
        'rgba(79, 172, 254, '  // Blue star
      ];
      const r = Math.random();
      if (r < 0.75) return colors[0]; // mostly white
      if (r < 0.85) return colors[1];
      if (r < 0.93) return colors[3];
      return colors[2];
    }
    
    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }
    
    onMouseMove(e) {
      this.mouse.active = true;
      this.mouse.targetX = e.clientX;
      this.mouse.targetY = e.clientY;
    }
    
    onMouseLeave() {
      this.mouse.active = false;
    }
    
    animate() {
      // Clear with slight trailing effect
      this.ctx.fillStyle = 'rgba(4, 2, 10, 0.1)';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      
      // Interpolate mouse coordinates smoothly
      this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.08;
      this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.08;
      
      for (let star of this.stars) {
        // Adjust stars position based on drift speed
        star.x += star.speedX;
        star.y += star.speedY;
        
        // Parallax offset based on cursor position
        let offsetX = 0;
        let offsetY = 0;
        if (this.mouse.active) {
          // Pull stars toward mouse slightly, scaled by depth
          const dx = this.mouse.x - this.canvas.width / 2;
          const dy = this.mouse.y - this.canvas.height / 2;
          offsetX = dx * 0.015 * star.depth;
          offsetY = dy * 0.015 * star.depth;
        }
        
        // Star wrapping around screen
        let finalX = star.x + offsetX;
        let finalY = star.y + offsetY;
        
        if (finalX < 0) star.x = this.canvas.width;
        if (finalX > this.canvas.width) star.x = 0;
        if (finalY < 0) star.y = this.canvas.height;
        if (finalY > this.canvas.height) star.y = 0;
        
        // Star Twinkle logic
        star.brightness += star.brightnessSpeed;
        if (star.brightness > 1 || star.brightness < 0.2) {
          star.brightnessSpeed = -star.brightnessSpeed;
        }
        
        // Draw star
        this.ctx.beginPath();
        this.ctx.fillStyle = star.color + star.brightness + ')';
        this.ctx.arc(finalX, finalY, star.size, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Optional subtle glow for larger stars
        if (star.size > 1.8 && star.brightness > 0.7) {
          this.ctx.shadowBlur = 8;
          this.ctx.shadowColor = star.color.replace(', ', ')');
          this.ctx.beginPath();
          this.ctx.arc(finalX, finalY, star.size + 1, 0, Math.PI * 2);
          this.ctx.fillStyle = star.color + (star.brightness * 0.35) + ')';
          this.ctx.fill();
          this.ctx.shadowBlur = 0; // reset
        }
      }
      
      requestAnimationFrame(() => this.animate());
    }
  }
  
  const starfield = new CanvasStarfield();

  // ==========================================================================
  // 2. PROCEDURAL SPACE SOUNDSCAPE ENGINE (WEB AUDIO API)
  // ==========================================================================
  class CosmicSynth {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.synthDrones = [];
      this.isPlaying = false;
      this.pulsarInterval = null;
    }
    
    init() {
      if (this.ctx) return;
      
      // Create context safely
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      // Setup master volume control
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      
      // Create low cosmic base drones
      this.createDrone(55, 0.4);  // Low A
      this.createDrone(110, 0.25); // Mid A
      this.createDrone(165, 0.15); // E harmonizer
      
      // Create sweeping filter (cosmic wind)
      this.setupCosmicWind();
      
      // Start pulsar periodic pings
      this.startPulsarPings();
    }
    
    createDrone(freq, gainVal) {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      
      osc.type = freq < 100 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      
      // Create filter to remove harsh harmonics
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 1.5, this.ctx.currentTime);
      
      gainNode.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      
      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGain);
      
      osc.start();
      
      this.synthDrones.push({ osc, gainNode, filter });
    }
    
    setupCosmicWind() {
      // Ambient wind sweep generator using modulator LFO
      const lfo = this.ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime); // very slow sweep
      
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(150, this.ctx.currentTime); // mod range
      
      // Base wind filter
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.setValueAtTime(300, this.ctx.currentTime);
      windFilter.Q.setValueAtTime(5, this.ctx.currentTime);
      
      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      
      // White noise generator simulated via simple custom buffer
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.03, this.ctx.currentTime);
      
      whiteNoise.connect(windFilter);
      windFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      
      whiteNoise.start();
      lfo.start();
    }
    
    startPulsarPings() {
      // Schedule pulsar pings occasionally
      this.pulsarInterval = setInterval(() => {
        if (!this.isPlaying) return;
        
        // Random chance of triggering pulsar ping
        if (Math.random() > 0.4) {
          this.triggerSparklePing();
        }
      }, 4000);
    }
    
    triggerSparklePing() {
      if (!this.ctx || this.ctx.state === 'suspended') return;
      
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      
      // Delay / Space feedback loop
      const delay = this.ctx.createDelay();
      const feedback = this.ctx.createGain();
      
      delay.delayTime.setValueAtTime(0.35, this.ctx.currentTime);
      feedback.gain.setValueAtTime(0.4, this.ctx.currentTime);
      
      osc.type = 'sine';
      // Pick random harmonics
      const baseFreq = 880 + Math.random() * 440;
      osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
      // Sweep pitch down
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.4, this.ctx.currentTime + 1.5);
      
      gainNode.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.08, this.ctx.currentTime + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.8);
      
      // Hook up delay
      osc.connect(gainNode);
      gainNode.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay); // feedback loop
      
      // Connect sound structures
      let lastNode = gainNode;
      
      // Dynamic spatial panning
      if (panner) {
        panner.pan.setValueAtTime((Math.random() - 0.5) * 1.8, this.ctx.currentTime); // full left/right field
        gainNode.connect(panner);
        delay.connect(panner);
        lastNode = panner;
      } else {
        delay.connect(this.masterGain);
      }
      
      lastNode.connect(this.masterGain);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 2.0);
    }
    
    triggerTelescopePing(freq = 440, isLock = false) {
      if (!this.ctx || this.ctx.state === 'suspended') return;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = isLock ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      
      gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
      if (isLock) {
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, this.ctx.currentTime + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.12, this.ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
      } else {
        // Subtle scan blips
        gain.gain.exponentialRampToValueAtTime(0.04, this.ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
      }
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);
    }
    
    triggerRocketThrust(duration = 5000) {
      if (!this.ctx || this.ctx.state === 'suspended') return;
      
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      
      // Low rumble
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(45, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(75, this.ctx.currentTime + duration / 1000);
      
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(80, this.ctx.currentTime);
      filter.frequency.linearRampToValueAtTime(250, this.ctx.currentTime + duration / 1000);
      
      // Volume ramp up then out
      gainNode.gain.setValueAtTime(0.01, this.ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.4, this.ctx.currentTime + 1.0);
      gainNode.gain.setValueAtTime(0.4, this.ctx.currentTime + (duration / 1000 - 1.0));
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration / 1000);
      
      // Noise buffer for engine hiss
      const bufferSize = this.ctx.sampleRate * (duration / 1000);
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const engineNoise = this.ctx.createBufferSource();
      engineNoise.buffer = noiseBuffer;
      
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
      noiseGain.gain.linearRampToValueAtTime(0.18, this.ctx.currentTime + 1.0);
      noiseGain.gain.setValueAtTime(0.18, this.ctx.currentTime + (duration / 1000 - 1.0));
      noiseGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration / 1000);
      
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(350, this.ctx.currentTime);
      
      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGain);
      
      engineNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      
      osc.start();
      engineNoise.start();
      
      osc.stop(this.ctx.currentTime + duration / 1000);
      engineNoise.stop(this.ctx.currentTime + duration / 1000);
    }
    
    toggleSound() {
      this.isPlaying = !this.isPlaying;
      
      if (this.isPlaying) {
        this.init();
        if (this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        // Unmute
        this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      } else {
        // Mute
        if (this.masterGain) {
          this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
        }
      }
      
      return this.isPlaying;
    }
    
    setVolume(val) {
      if (this.masterGain && this.isPlaying) {
        this.masterGain.gain.setValueAtTime(val, this.ctx.currentTime);
      }
    }
  }
  
  const synth = new CosmicSynth();

  // Volume slider events
  const volumeSlider = document.getElementById('volume-slider');
  volumeSlider.addEventListener('input', (e) => {
    synth.setVolume(parseFloat(e.target.value));
  });

  // Audio Toggle Switch Handler
  const btnAudioToggle = document.getElementById('btn-audio-toggle');
  btnAudioToggle.addEventListener('click', () => {
    const isPlaying = synth.toggleSound();
    if (isPlaying) {
      btnAudioToggle.classList.add('playing');
      btnAudioToggle.querySelector('i').className = 'fa-solid fa-volume-high';
      btnAudioToggle.setAttribute('title', 'Mute Space Ambient Sound');
    } else {
      btnAudioToggle.classList.remove('playing');
      btnAudioToggle.querySelector('i').className = 'fa-solid fa-volume-xmark';
      btnAudioToggle.setAttribute('title', 'Play Space Ambient Sound');
    }
  });

  // ==========================================================================
  // 3. SINGLE PAGE LAYOUT NAV SYSTEM
  // ==========================================================================
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.app-section');
  
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      const targetId = link.getAttribute('data-sec');
      
      // Update links styling
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      
      // Show/Hide page elements smoothly
      sections.forEach(sec => {
        if (sec.id === targetId) {
          sec.classList.add('active-section');
        } else {
          sec.classList.remove('active-section');
        }
      });
      
      // Trigger canvas starfield adjustments if necessary
      starfield.resize();
    });
  });

  // CTA Explore Button Handler
  document.getElementById('cta-explore').addEventListener('click', (e) => {
    e.preventDefault();
    const explorerLink = document.querySelector('[data-sec="explorer"]');
    if (explorerLink) explorerLink.click();
  });

  // ==========================================================================
  // 4. PLANETARY EXPLORER SYSTEM
  // ==========================================================================
  const planetData = {
    earth: {
      title: "EARTH",
      class: "Terrestrial Biosphere Sanctuary",
      desc: "Earth is our birthplace and the only astronomical object known to harbor organic life. Its liquid water crust, oxygen-rich shield, and active geomagnetic field maintain a stable home for billions of biological species.",
      gravity: "9.81 m/s²",
      distance: "1.00 AU",
      period: "24.0 Hours",
      temp: "15°C",
      color: "var(--neon-cyan)",
      image: "assets/images/earth.png"
    },
    mars: {
      title: "MARS",
      class: "Oxidized Desert Outpost",
      desc: "Mars is a freezing rust-hued desert with a thin atmospheric envelope. Covered in iron oxide dust, it features solar system superlatives like Olympus Mons volcano and Valles Marineris canyon system.",
      gravity: "3.71 m/s²",
      distance: "1.52 AU",
      period: "24.6 Hours",
      temp: "-62°C",
      color: "var(--neon-orange)",
      image: "assets/images/mars.png"
    },
    jupiter: {
      title: "JUPITER",
      class: "Jovian Gas Giant",
      desc: "Jupiter is a gas giant containing double the mass of all other planets in the system combined. Lacking a solid surface, its atmosphere is composed of helium/hydrogen gas bands and the ancient Great Red Spot storm.",
      gravity: "24.79 m/s²",
      distance: "5.20 AU",
      period: "9.9 Hours",
      temp: "-108°C",
      color: "var(--solar-gold)",
      image: "assets/images/jupiter.png"
    },
    saturn: {
      title: "SATURN",
      class: "Ringed Gas Colossus",
      desc: "Saturn is a gas titan distinguished by its extensive ring structure composed of billions of ice debris particles and rocky dust. It has the lowest planetary density, and would float on Earth's oceans.",
      gravity: "10.44 m/s²",
      distance: "9.58 AU",
      period: "10.7 Hours",
      temp: "-139°C",
      color: "var(--ring-gold)",
      image: "assets/images/saturn.png"
    }
  };

  const planetButtons = document.querySelectorAll('.planet-btn');
  const planetImage = document.getElementById('planet-image');
  const planetTitle = document.getElementById('planet-title');
  const planetClass = document.getElementById('planet-class');
  const planetDesc = document.getElementById('planet-desc');
  const telGravity = document.getElementById('tel-gravity');
  const telDistance = document.getElementById('tel-distance');
  const telPeriod = document.getElementById('tel-period');
  const telTemp = document.getElementById('tel-temp');
  const planetCard = document.getElementById('planet-card');

  planetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const planetKey = btn.getAttribute('data-planet');
      const data = planetData[planetKey];
      
      // Update active button
      planetButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // Fade out planet detail panel briefly
      planetCard.style.opacity = '0.3';
      planetCard.style.transform = 'translateY(5px)';
      
      setTimeout(() => {
        // Load data parameters
        planetImage.src = data.image;
        planetImage.alt = data.title;
        planetTitle.textContent = data.title;
        planetClass.textContent = data.class;
        planetClass.style.color = data.color;
        planetDesc.textContent = data.desc;
        telGravity.textContent = data.gravity;
        telDistance.textContent = data.distance;
        telPeriod.textContent = data.period;
        telTemp.textContent = data.temp;
        
        // Tilt glows matching the planet theme
        document.querySelector('.planet-glow').style.boxShadow = `inset -10px -10px 40px rgba(0,0,0,0.95), 0 0 45px ${data.color}33`;
        
        // Fade in details
        planetCard.style.opacity = '1';
        planetCard.style.transform = 'translateY(0)';
      }, 250);
    });
  });

  // Interactive 3D Orbit/Tilt Effect on Hover
  const planetSphereWrapper = document.querySelector('.planet-sphere-wrapper');
  planetCard.addEventListener('mousemove', (e) => {
    const rect = planetSphereWrapper.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width/2;
    const y = e.clientY - rect.top - rect.height/2;
    
    // Normalize coordinates
    const rotateX = -(y / (rect.height / 2)) * 15; // Max 15 deg tilt
    const rotateY = (x / (rect.width / 2)) * 15;
    
    planetSphereWrapper.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });
  
  planetCard.addEventListener('mouseleave', () => {
    planetSphereWrapper.style.transform = 'rotateX(0) rotateY(0)';
  });


  // ==========================================================================
  // 5. VIRTUAL TELESCOPE & SCANNER SYSTEM
  // ==========================================================================
  const telescopeArea = document.getElementById('telescope-area');
  const starMap = document.getElementById('star-map');
  const valRa = document.getElementById('val-ra');
  const valDec = document.getElementById('val-dec');
  
  const led = document.getElementById('scanning-led');
  const scannerStatus = document.getElementById('scanner-status');
  const signalStrength = document.getElementById('signal-strength');
  const signalStrengthText = document.getElementById('signal-strength-text');
  
  const readoutIdle = document.getElementById('readout-idle');
  const readoutActive = document.getElementById('readout-active');
  const anomalyImg = document.getElementById('anomaly-img');
  const anomalyTitle = document.getElementById('anomaly-title');
  const anomalyDesc = document.getElementById('anomaly-desc');
  const specType = document.getElementById('spec-type');
  const specDist = document.getElementById('spec-dist');
  const specSpec = document.getElementById('spec-spec');

  // Drag coordinates mapping variables
  let isDragging = false;
  let startX, startY;
  let mapX = -400, mapY = -400; // matching default offset styles
  
  const viewportWidth = 560; // Approximate display area width
  const viewportHeight = 400; // Approximate display area height
  
  // Coordinates of our targets relative to the starMap coordinate plane
  // Map dimensions are 1200x1200px
  // Target style coordinates are top: 30% (360px), left: 70% (840px)
  // Target style coordinates are top: 75% (900px), left: 25% (300px)
  const targets = [
    {
      id: 'anomaly-galaxy',
      mapX: 840,
      mapY: 360,
      title: "ANDROMEDA GALAXY (M31)",
      desc: "Andromeda is a massive spiral galaxy lying roughly 2.5 million light-years away. Hosting nearly one trillion stars, it is currently locked on a gravitational trajectory to merge with our Milky Way galaxy in approximately 4.5 billion years.",
      type: "Spiral Galaxy (Sb Group)",
      distance: "2.537 Million Light Years",
      spectral: "Composite G-Type Core Mix",
      image: "assets/images/telescope_galaxy.png",
      detected: false
    },
    {
      id: 'anomaly-pulsar',
      mapX: 300,
      mapY: 900,
      title: "CRAB NEBULA PULSAR (PSR B0531+21)",
      desc: "The Crab Pulsar is a rapidly rotating neutron star formed in the supernova detonation of 1054 AD. It spins 30.2 times per second, emitting focused radio waves and extreme high-frequency gamma bursts into interstellar space.",
      type: "Rotating Neutron Star (Pulsar)",
      distance: "6,523 Light Years",
      spectral: "Neutron Core - Extreme Radio/Gamma",
      image: "assets/images/nebula_hero.png", // reusing the beautiful nebula image
      detected: false
    }
  ];

  // Dragging event handlers
  telescopeArea.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX - mapX;
    startY = e.clientY - mapY;
    telescopeArea.style.cursor = 'grabbing';
    document.querySelector('.viewfinder-drag-indicator').style.display = 'none';
  });

  window.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      telescopeArea.style.cursor = 'grab';
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    // Bounds clamping: viewport size limits dragging out of boundaries
    // Map size is 1200x1200px, Viewport is roughly 560x400
    // Minimum offset should be -(MapSize - ViewportSize)
    const viewWidth = telescopeArea.clientWidth;
    const viewHeight = telescopeArea.clientHeight;
    
    mapX = e.clientX - startX;
    mapY = e.clientY - startY;
    
    const minX = -(1200 - viewWidth);
    const minY = -(1200 - viewHeight);
    
    if (mapX > 0) mapX = 0;
    if (mapX < minX) mapX = minX;
    if (mapY > 0) mapY = 0;
    if (mapY < minY) mapY = minY;
    
    starMap.style.transform = `translate(${mapX}px, ${mapY}px)`;
    
    updateTelemetry(viewWidth, viewHeight);
  });

  // Calculate scan indicators
  function updateTelemetry(viewWidth, viewHeight) {
    // Telescope center is at center of viewport
    const centerMapX = -mapX + (viewWidth / 2);
    const centerMapY = -mapY + (viewHeight / 2);
    
    // Convert map coordinates to astronomical coordinates representation
    const raHour = Math.floor(centerMapX / 50);
    const raMin = Math.floor((centerMapX % 50) * 1.2);
    const decDeg = Math.floor(centerMapY / 12) - 45;
    const decMin = Math.floor((centerMapY % 12) * 5);
    
    valRa.textContent = `${raHour}h ${raMin}m`;
    valDec.textContent = `${decDeg > 0 ? '+' : ''}${decDeg}° ${decMin}'`;
    
    // Find closest target
    let minDistance = 999999;
    let closestTarget = null;
    
    for (let target of targets) {
      const dx = centerMapX - target.mapX;
      const dy = centerMapY - target.mapY;
      const distance = Math.sqrt(dx*dx + dy*dy);
      
      if (distance < minDistance) {
        minDistance = distance;
        closestTarget = target;
      }
    }
    
    // Signal strength math: full signal at distance = 0, no signal beyond 80px
    let signalStrengthVal = 0;
    if (minDistance < 80) {
      signalStrengthVal = Math.round(100 - (minDistance * 1.25));
      signalStrengthVal = Math.max(0, Math.min(100, signalStrengthVal));
    }
    
    // Set UI displays
    signalStrength.style.width = `${signalStrengthVal}%`;
    signalStrengthText.textContent = `${signalStrengthVal}%`;
    
    // Sound generation blips based on signal proximity
    if (signalStrengthVal > 15 && signalStrengthVal < 90 && Math.random() > 0.88) {
      synth.triggerTelescopePing(300 + (signalStrengthVal * 4), false);
    }
    
    // Scanner LEDs and status text states
    if (signalStrengthVal === 0) {
      led.className = 'status-led led-green';
      scannerStatus.textContent = 'READY FOR SCANNING';
      showReadoutIdle();
    } else if (signalStrengthVal > 0 && signalStrengthVal < 92) {
      led.className = 'status-led led-yellow';
      scannerStatus.textContent = 'SCANNING INTRUDING SIGNAL...';
      showReadoutIdle();
    } else if (signalStrengthVal >= 92) {
      led.className = 'status-led led-red';
      scannerStatus.textContent = 'LOCK ACQUIRED - DECODING SIGNAL';
      
      if (!closestTarget.detected) {
        closestTarget.detected = true;
        synth.triggerTelescopePing(880, true); // Lock ping audio
      }
      
      showReadoutActive(closestTarget);
    }
  }

  function showReadoutIdle() {
    readoutIdle.classList.remove('hidden');
    readoutActive.classList.add('hidden');
  }

  function showReadoutActive(target) {
    readoutIdle.classList.add('hidden');
    readoutActive.classList.remove('hidden');
    
    anomalyImg.src = target.image;
    anomalyTitle.textContent = target.title;
    anomalyDesc.textContent = target.desc;
    specType.textContent = target.type;
    specDist.textContent = target.distance;
    specSpec.textContent = target.spectral;
  }

  // Recalibrate Button Handler (Snaps viewport map back to center area)
  document.getElementById('btn-manual-sync').addEventListener('click', () => {
    mapX = -400;
    mapY = -400;
    starMap.style.transform = `translate(${mapX}px, ${mapY}px)`;
    
    // Reset detections
    targets.forEach(t => t.detected = false);
    
    const viewWidth = telescopeArea.clientWidth;
    const viewHeight = telescopeArea.clientHeight;
    updateTelemetry(viewWidth, viewHeight);
    
    synth.triggerTelescopePing(660, false);
  });

  // ==========================================================================
  // 6. COSMIC CALCULATOR SYSTEM
  // ==========================================================================
  const earthWeightInput = document.getElementById('earth-weight');
  const earthAgeInput = document.getElementById('earth-age');
  const btnCalculate = document.getElementById('btn-calculate');

  btnCalculate.addEventListener('click', () => {
    const earthWeight = parseFloat(earthWeightInput.value);
    const earthAge = parseFloat(earthAgeInput.value);
    
    if (isNaN(earthWeight) || isNaN(earthAge) || earthWeight <= 0 || earthAge <= 0) {
      return;
    }
    
    // Gravity calculations (Earth base g = 9.81)
    const marsW = (earthWeight * 0.378).toFixed(1);
    const jupiterW = (earthWeight * 2.528).toFixed(1);
    const neptuneW = (earthWeight * 1.137).toFixed(1);
    
    // Orbit calculations (Orbital period in Earth years)
    const marsA = (earthAge / 1.881).toFixed(2);
    const jupiterA = (earthAge / 11.86).toFixed(2);
    const neptuneA = (earthAge / 164.8).toFixed(3);
    
    // Apply counting animations
    animateValue('mars-weight', 0, marsW, 800, ' kg');
    animateValue('mars-age', 0, marsA, 800, ' Solar Yrs');
    
    animateValue('jupiter-weight', 0, jupiterW, 800, ' kg');
    animateValue('jupiter-age', 0, jupiterA, 800, ' Solar Yrs');
    
    animateValue('neptune-weight', 0, neptuneW, 800, ' kg');
    animateValue('neptune-age', 0, neptuneA, 800, ' Solar Yrs');
    
    // Trigger synth beep on calculation completion
    synth.triggerTelescopePing(740, false);
  });

  // Utility counting up anim
  function animateValue(id, start, end, duration, suffix = '') {
    const obj = document.getElementById(id);
    let startTimestamp = null;
    const endVal = parseFloat(end);
    const endStr = String(end);
    const isFloat = endStr.indexOf('.') !== -1;
    const decimals = isFloat ? endStr.split('.')[1].length : 0;
    
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const val = progress * (endVal - start) + start;
      obj.textContent = val.toFixed(decimals) + suffix;
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }

  // ==========================================================================
  // 7. RECUPERATION & LAUNCH REGISTRATION SYSTEM
  // ==========================================================================
  const voyageForm = document.getElementById('voyage-form');
  const launchOverlay = document.getElementById('launch-overlay');
  const launchSuccess = document.getElementById('launch-success');
  const countdownNum = document.getElementById('countdown-num');
  const launchMsg = document.getElementById('launch-msg');
  
  const fieldName = document.getElementById('crew-name');
  const fieldEmail = document.getElementById('crew-email');
  const fieldAgreement = document.getElementById('crew-agreement');

  voyageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Reset validation states
    let isValid = true;
    
    document.querySelectorAll('.form-group').forEach(fg => fg.classList.remove('has-error'));
    
    if (fieldName.value.trim() === '') {
      fieldName.parentElement.classList.add('has-error');
      isValid = false;
    }
    
    // Simple Email Regex check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(fieldEmail.value.trim())) {
      fieldEmail.parentElement.classList.add('has-error');
      isValid = false;
    }
    
    if (!fieldAgreement.checked) {
      fieldAgreement.parentElement.classList.add('has-error');
      isValid = false;
    }
    
    if (!isValid) return;
    
    // Trigger launch sequence!
    startVoyageLaunchSequence();
  });

  function startVoyageLaunchSequence() {
    launchOverlay.classList.remove('hidden');
    voyageForm.classList.add('hidden');
    
    // Trigger low rumble rocket engines synthesizer
    synth.triggerRocketThrust(6000);
    
    // Countdowns lists
    let count = 5;
    countdownNum.textContent = count;
    
    const statuses = [
      "IGNITING LIQUID THERMONUCLEAR ENGINE...",
      "CALIBRATING DISPLACEMENT CORE CORRIDORS...",
      "STABILIZING QUANTUM WARP COIL CHANNELS...",
      "SYSTEM DEVIATION ZERO - ROCKET THRUST MAX...",
      "WARP WINDOW OPEN - DEPARTURE INITIATED!"
    ];
    
    launchMsg.textContent = statuses[0];
    
    // Shake screen during engine build up
    const container = document.getElementById('voyage-wrapper');
    container.style.animation = 'shake 0.15s infinite';
    
    const countdownTimer = setInterval(() => {
      count--;
      countdownNum.textContent = count;
      launchMsg.textContent = statuses[5 - count] || statuses[4];
      
      // Screen Flash
      const flash = document.createElement('div');
      flash.style.position = 'fixed';
      flash.style.top = '0';
      flash.style.left = '0';
      flash.style.width = '100vw';
      flash.style.height = '100vh';
      flash.style.background = 'white';
      flash.style.zIndex = '9999';
      flash.style.opacity = '0.2';
      flash.style.pointerEvents = 'none';
      document.body.appendChild(flash);
      setTimeout(() => flash.remove(), 100);
      
      if (count === 0) {
        clearInterval(countdownTimer);
        container.style.animation = ''; // stop shaking
        
        // Show success boarding card
        setTimeout(() => {
          launchOverlay.classList.add('hidden');
          showBoardingTicket();
        }, 800);
      }
    }, 1200);
  }

  function showBoardingTicket() {
    launchSuccess.classList.remove('hidden');
    
    // Grab form values
    const name = fieldName.value;
    const specialtyText = document.getElementById('crew-specialty').options[document.getElementById('crew-specialty').selectedIndex].text;
    const destText = document.getElementById('crew-dest').options[document.getElementById('crew-dest').selectedIndex].text;
    
    document.getElementById('pass-name').textContent = name.toUpperCase();
    document.getElementById('pass-role').textContent = specialtyText.toUpperCase();
    document.getElementById('pass-destination').textContent = destText.toUpperCase();
  }

  // Reset Button Handler
  document.getElementById('btn-reset-form').addEventListener('click', () => {
    launchSuccess.classList.add('hidden');
    voyageForm.classList.remove('hidden');
    
    // Clear inputs
    voyageForm.reset();
  });
});
