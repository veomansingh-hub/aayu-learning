import React, { useState, useEffect, useRef } from 'react';
import { speak, playSoundEffect } from '../utils/speech';
import { logLearnedItem } from '../utils/tracker';
import { ArrowLeft, Orbit, HelpCircle, RefreshCw } from 'lucide-react';

export default function WonderLab({ onBack }) {
  const [activeExperiment, setActiveExperiment] = useState('gravity'); // 'gravity' | 'magnet' | 'buoyancy'
  const canvasRef = useRef(null);
  const animationFrameId = useRef(null);

  // States for experiments
  const [gravityPreset, setGravityPreset] = useState('earth'); // 'earth' | 'moon' | 'space'
  const [hasAir, setHasAir] = useState(true);
  const [magnetStrength, setMagnetStrength] = useState('medium'); // 'off' | 'medium' | 'strong'
  const [isSuccess, setIsSuccess] = useState(false);

  // Constants
  const GRAVITY_VALS = { earth: 0.6, moon: 0.1, space: 0 };
  const FLUID_DENSITIES = { water: 1.0, oil: 0.8, honey: 1.5 };

  // Setup/Run simulations inside canvas
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');

    // Run custom setups depending on selection
    if (activeExperiment === 'gravity') {
      runGravitySimulation(ctx, canvas);
    } else if (activeExperiment === 'magnet') {
      runMagnetSimulation(ctx, canvas);
    } else if (activeExperiment === 'buoyancy') {
      runBuoyancySimulation(ctx, canvas);
    }

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [activeExperiment, gravityPreset, hasAir, magnetStrength]);

  const speakConcept = (concept) => {
    playSoundEffect('pop');
    if (concept === 'gravity') {
      speak("Gravity is an invisible pull that brings things down to Earth! In space, there is no gravity, so you float!", "en-GB");
    } else if (concept === 'magnet') {
      speak("Magnets pull metallic things like iron paperclips closer. They do not pull wood or rubber!", "en-GB");
    } else if (concept === 'buoyancy') {
      speak("Floating and Sinking! Heavy things like stones sink to the bottom. Light things like wood blocks float on top of water!", "en-GB");
    }
  };

  // --- 1. GRAVITY SIMULATOR ---
  const runGravitySimulation = (ctx, canvas) => {
    const g = GRAVITY_VALS[gravityPreset];
    const items = [
      { name: 'Apple', emoji: '🍎', x: canvas.width * 0.25, y: 50, vy: 0, weight: 1.0, size: 30, airDrag: 0.01, isBouncing: false },
      { name: 'Feather', emoji: '🪶', x: canvas.width * 0.5, y: 50, vy: 0, weight: 0.05, size: 25, airDrag: 0.12, isBouncing: false },
      { name: 'Gold Ball', emoji: '🟡', x: canvas.width * 0.75, y: 50, vy: 0, weight: 3.5, size: 35, airDrag: 0.005, isBouncing: false }
    ];

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw background sky
      let bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      if (gravityPreset === 'earth') {
        bgGrad.addColorStop(0, '#c3e8ff');
        bgGrad.addColorStop(1, '#e3f6ff');
      } else if (gravityPreset === 'moon') {
        bgGrad.addColorStop(0, '#1e293b');
        bgGrad.addColorStop(1, '#0f172a');
      } else {
        bgGrad.addColorStop(0, '#020617');
        bgGrad.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw surface ground
      ctx.fillStyle = gravityPreset === 'space' ? '#1e293b' : '#475569';
      ctx.fillRect(0, canvas.height - 40, canvas.width, 40);

      // Label ground
      ctx.fillStyle = '#f8fafc';
      ctx.font = '14px Fredoka, sans-serif';
      ctx.fillText(gravityPreset === 'space' ? "NO GROUND (ZERO G)" : "GROUND", 20, canvas.height - 15);

      // Render/update items
      items.forEach(item => {
        // Physics update
        if (gravityPreset !== 'space') {
          // Accelerate due to gravity
          item.vy += g;
          // Apply air drag
          if (hasAir) {
            item.vy -= item.vy * item.airDrag;
          }
        }
        item.y += item.vy;

        // Collision with ground
        const bottomY = canvas.height - 40 - item.size;
        if (item.y > bottomY) {
          item.y = bottomY;
          if (Math.abs(item.vy) > 1.5) {
            item.vy = -item.vy * 0.45; // Bounce absorption
            if (!item.isBouncing) {
              playSoundEffect('pop');
              item.isBouncing = true;
              setTimeout(() => { item.isBouncing = false; }, 200);
            }
          } else {
            item.vy = 0;
          }
        }

        // Draw item
        ctx.font = `${item.size * 1.5}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.emoji, item.x, item.y);

        // Name Tag
        ctx.font = '12px Fredoka, sans-serif';
        ctx.fillStyle = gravityPreset === 'earth' ? '#1e293b' : '#cbd5e1';
        ctx.fillText(item.name, item.x, item.y - item.size - 10);
      });

      animationFrameId.current = requestAnimationFrame(animate);
    };

    animate();

    // Reset helper
    canvas.onclick = () => {
      items.forEach(item => {
        item.y = 50;
        item.vy = 0;
      });
      speak("Drop! चीज़ें नीचे गिरीं!", "en-GB");
    };
  };

  // --- 2. MAGNET COLLECTOR ---
  const runMagnetSimulation = (ctx, canvas) => {
    let mouse = { x: canvas.width / 2, y: canvas.height / 2 };

    const items = [
      { name: 'Paperclip', emoji: '📎', x: 80, y: 150, vx: 0, vy: 0, isMagnetic: true, isAttached: false, size: 25 },
      { name: 'Spoon', emoji: '🥄', x: 220, y: 280, vx: 0, vy: 0, isMagnetic: true, isAttached: false, size: 30 },
      { name: 'Nail', emoji: '📌', x: 120, y: 320, vx: 0, vy: 0, isMagnetic: true, isAttached: false, size: 22 },
      { name: 'Wooden Toy', emoji: '🪵', x: 380, y: 180, vx: 0, vy: 0, isMagnetic: false, size: 35 },
      { name: 'Duck', emoji: '🦆', x: canvas.width - 120, y: 280, vx: 0, vy: 0, isMagnetic: false, size: 35 },
      { name: 'Leaf', emoji: '🍂', x: canvas.width - 180, y: 120, vx: 0, vy: 0, isMagnetic: false, size: 28 },
    ];

    const getMousePos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      mouse.x = clientX - rect.left;
      mouse.y = clientY - rect.top;
    };

    canvas.onmousemove = getMousePos;
    canvas.ontouchmove = getMousePos;

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw magnet fields animations if strength > off
      if (magnetStrength !== 'off') {
        const forceRadius = magnetStrength === 'medium' ? 140 : 250;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.08)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, forceRadius * 0.5, 0, Math.PI * 2);
        ctx.arc(mouse.x, mouse.y, forceRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw drop area (Box)
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(canvas.width - 150, 20, 130, 80);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 3;
      ctx.strokeRect(canvas.width - 150, 20, 130, 80);
      ctx.font = '14px Fredoka, sans-serif';
      ctx.fillStyle = '#854d0e';
      ctx.fillText("Metal Chest", canvas.width - 85, 60);

      // Render items
      items.forEach(item => {
        if (item.isMagnetic && !item.isAttached && magnetStrength !== 'off') {
          const dx = mouse.x - item.x;
          const dy = mouse.y - item.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const pullDist = magnetStrength === 'medium' ? 140 : 250;

          if (dist < pullDist) {
            // Apply magnetic attraction force
            const force = (pullDist - dist) / pullDist * 3.5;
            item.vx += (dx / dist) * force;
            item.vy += (dy / dist) * force;
            
            // Draw magnetic field pull line
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
            ctx.setLineDash([2, 5]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(item.x, item.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        // Apply velocities & damping
        item.x += item.vx;
        item.y += item.vy;
        item.vx *= 0.85;
        item.vy *= 0.85;

        // Snap to magnet if very close
        if (item.isMagnetic && magnetStrength !== 'off') {
          const dist = Math.sqrt((mouse.x - item.x)**2 + (mouse.y - item.y)**2);
          if (dist < 30) {
            item.isAttached = true;
            item.x = mouse.x + (Math.random() * 20 - 10);
            item.y = mouse.y + 20 + (Math.random() * 10);
          }
        }

        // Handle item drop in chest
        if (item.isAttached && item.x > canvas.width - 150 && item.y < 100) {
          item.isAttached = false;
          item.isMagnetic = false; // Kept in box
          item.x = canvas.width - 85 + (Math.random() * 40 - 20);
          item.y = 70;
          playSoundEffect('success');
          speak(`Collected! धातु (Metal)!`, 'en-GB');
          logLearnedItem('scienceConcepts', 'magnetism');
        }

        // Boundary collision
        if (item.x < 20) item.x = 20;
        if (item.x > canvas.width - 20) item.x = canvas.width - 20;
        if (item.y < 20) item.y = 20;
        if (item.y > canvas.height - 20) item.y = canvas.height - 20;

        // Draw items
        ctx.font = `${item.size * 1.5}px Fredoka, sans-serif`;
        ctx.fillText(item.emoji, item.x, item.y);

        ctx.font = '10px Fredoka, sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText(item.name, item.x, item.y - item.size);
      });

      // Draw Magnet cursor
      ctx.font = '55px Fredoka, sans-serif';
      ctx.fillText('🧲', mouse.x, mouse.y);

      animationFrameId.current = requestAnimationFrame(animate);
    };

    animate();
  };

  // --- 3. FLOAT OR SINK POND ---
  const runBuoyancySimulation = (ctx, canvas) => {
    let mouse = { x: canvas.width / 2, y: canvas.height / 2, isDown: false, targetItem: null };
    const waterY = canvas.height * 0.45; // Water line

    const items = [
      { name: 'Toy Boat', emoji: '⛵', x: 80, y: 80, density: 0.3, size: 35, vy: 0, inWater: false },
      { name: 'Stone', emoji: '🪨', x: 180, y: 80, density: 2.8, size: 30, vy: 0, inWater: false },
      { name: 'Rubber Duck', emoji: '🦆', x: 280, y: 80, density: 0.2, size: 32, vy: 0, inWater: false },
      { name: 'Coin', emoji: '🪙', x: 380, y: 80, density: 4.5, size: 25, vy: 0, inWater: false },
      { name: 'Leaf', emoji: '🍃', x: 480, y: 80, density: 0.45, size: 28, vy: 0, inWater: false }
    ];

    const getMouseCoords = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    };

    canvas.onmousedown = (e) => {
      const { x, y } = getMouseCoords(e);
      items.forEach(item => {
        const dx = x - item.x;
        const dy = y - item.y;
        if (Math.sqrt(dx*dx + dy*dy) < 35) {
          mouse.targetItem = item;
          playSoundEffect('pop');
        }
      });
      mouse.isDown = true;
    };

    canvas.ontouchstart = (e) => {
      const { x, y } = getMouseCoords(e);
      items.forEach(item => {
        const dx = x - item.x;
        const dy = y - item.y;
        if (Math.sqrt(dx*dx + dy*dy) < 35) {
          mouse.targetItem = item;
          playSoundEffect('pop');
        }
      });
      mouse.isDown = true;
    };

    canvas.onmousemove = (e) => {
      if (mouse.isDown && mouse.targetItem) {
        const { x, y } = getMouseCoords(e);
        mouse.targetItem.x = x;
        mouse.targetItem.y = y;
        mouse.targetItem.vy = 0;
      }
    };

    canvas.ontouchmove = (e) => {
      if (mouse.isDown && mouse.targetItem) {
        const { x, y } = getMouseCoords(e);
        mouse.targetItem.x = x;
        mouse.targetItem.y = y;
        mouse.targetItem.vy = 0;
      }
    };

    canvas.onmouseup = () => {
      if (mouse.targetItem) {
        // Evaluate float or sink response on drop
        const item = mouse.targetItem;
        if (item.y > waterY) {
          if (item.density > 1.0) {
            speak(`${item.name} Sinks! डूब गया! Because it is heavy.`, 'en-GB');
          } else {
            speak(`${item.name} Floats! तैर रहा है! Because it is light.`, 'en-GB');
          }
          logLearnedItem('scienceConcepts', 'buoyancy');
        }
      }
      mouse.isDown = false;
      mouse.targetItem = null;
    };

    canvas.ontouchend = canvas.onmouseup;

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Sky background
      ctx.fillStyle = '#f0fdfa';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw water
      ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.fillRect(0, waterY, canvas.width, canvas.height - waterY);

      // Wave highlights
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.arc(i + 20, waterY, 15, 0, Math.PI, true);
        ctx.fill();
      }

      // Draw water surface text label
      ctx.fillStyle = '#0369a1';
      ctx.font = '14px Fredoka, sans-serif';
      ctx.fillText("WATER POND", 30, waterY + 25);

      // Render/Update items
      items.forEach(item => {
        if (item !== mouse.targetItem) {
          // Physics equations
          if (item.y < waterY) {
            // Air fall gravity
            item.vy += 0.4;
            item.y += item.vy;
          } else {
            // Fluid physics buoyancy
            // Buoyant force: proportional to fluid displacement
            const gravityForce = item.density * 0.4;
            const buoyantForce = 1.0 * 0.55; // Water density is 1.0
            
            const netForce = gravityForce - buoyantForce;
            item.vy += netForce;
            // Apply drag dampening in water
            item.vy *= 0.85;
            item.y += item.vy;

            // Rest on floor if sinking
            const bottomFloor = canvas.height - 30;
            if (item.y > bottomFloor) {
              item.y = bottomFloor;
              item.vy = 0;
            }
            
            // Limit floating height
            if (item.density < 1.0 && item.y < waterY + 10) {
              item.y = waterY + 5;
              item.vy = 0;
            }
          }
        }

        // Boundaries
        if (item.x < 30) item.x = 30;
        if (item.x > canvas.width - 30) item.x = canvas.width - 30;

        // Draw item
        ctx.font = `${item.size * 1.5}px Fredoka, sans-serif`;
        ctx.fillText(item.emoji, item.x, item.y);
      });

      animationFrameId.current = requestAnimationFrame(animate);
    };

    animate();
  };

  return (
    <div className="science-container">
      <div className="panel-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={24} />
          <span>Home</span>
        </button>
        <h2 className="title-fun">Wonder Lab 🔬</h2>
        <button className="icon-btn-round yellow" onClick={() => speakConcept(activeExperiment)}>
          <HelpCircle size={20} />
          <span>Explain</span>
        </button>
      </div>

      <div className="science-layout">
        {/* Simulator controls sidebar */}
        <div className="science-controls">
          <button 
            className={`sci-tab ${activeExperiment === 'gravity' ? 'active' : ''}`}
            onClick={() => { setActiveExperiment('gravity'); playSoundEffect('click'); }}
          >
            🪐 Gravity Game
          </button>
          <button 
            className={`sci-tab ${activeExperiment === 'magnet' ? 'active' : ''}`}
            onClick={() => { setActiveExperiment('magnet'); playSoundEffect('click'); }}
          >
            🧲 Magnet Collector
          </button>
          <button 
            className={`sci-tab ${activeExperiment === 'buoyancy' ? 'active' : ''}`}
            onClick={() => { setActiveExperiment('buoyancy'); playSoundEffect('click'); }}
          >
            ⛵ Float or Sink?
          </button>
        </div>

        {/* Simulator Canvas Display */}
        <div className="science-canvas-view">
          <canvas ref={canvasRef} className="science-canvas" />

          {/* Preset options contextual menu */}
          <div className="science-options">
            {activeExperiment === 'gravity' && (
              <>
                <button 
                  className={`opt-btn ${gravityPreset === 'earth' ? 'active' : ''}`}
                  onClick={() => setGravityPreset('earth')}
                >
                  🌍 Earth
                </button>
                <button 
                  className={`opt-btn ${gravityPreset === 'moon' ? 'active' : ''}`}
                  onClick={() => setGravityPreset('moon')}
                >
                  🌙 Moon (Low G)
                </button>
                <button 
                  className={`opt-btn ${gravityPreset === 'space' ? 'active' : ''}`}
                  onClick={() => setGravityPreset('space')}
                >
                  🚀 Space (Zero G)
                </button>
                <button 
                  className={`opt-btn ${hasAir ? 'active' : ''}`}
                  onClick={() => setHasAir(!hasAir)}
                >
                  💨 {hasAir ? 'With Air' : 'Vacuum'}
                </button>
              </>
            )}

            {activeExperiment === 'magnet' && (
              <>
                <button 
                  className={`opt-btn ${magnetStrength === 'off' ? 'active' : ''}`}
                  onClick={() => setMagnetStrength('off')}
                >
                  ❌ Magnet Off
                </button>
                <button 
                  className={`opt-btn ${magnetStrength === 'medium' ? 'active' : ''}`}
                  onClick={() => setMagnetStrength('medium')}
                >
                  🧲 Medium Pull
                </button>
                <button 
                  className={`opt-btn ${magnetStrength === 'strong' ? 'active' : ''}`}
                  onClick={() => setMagnetStrength('strong')}
                >
                  ⚡ Super Pull!
                </button>
              </>
            )}

            {activeExperiment === 'buoyancy' && (
              <span className="science-guide-text">
                💡 Drag and drop objects into the water to see if they float or sink!
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
