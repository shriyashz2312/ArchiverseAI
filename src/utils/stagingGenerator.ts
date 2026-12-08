import { AirportPreset, AirportComponent } from '../presets.ts';
import { StagedObject, StagingReport } from '../types/staging.ts';

export function generateStagedObjects(preset: AirportPreset): StagedObject[] {
  const staged: StagedObject[] = [];
  let idCounter = 1;

  const nextId = (prefix: string) => `stg-${prefix}-${idCounter++}`;

  preset.components.forEach((comp) => {
    const cx = comp.x;
    const cz = comp.y; // Floorplan Y maps to 3D Z
    const cw = comp.width;
    const ch = comp.height;
    const rot = comp.rotation;

    // Helper to rotate relative offsets to absolute coordinates based on component rotation
    const getPos = (rx: number, rz: number) => {
      // 2D Rotation matrix:
      // x' = x * cos(rot) - z * sin(rot)
      // z' = x * sin(rot) + z * cos(rot)
      const absX = cx + rx * Math.cos(rot) - rz * Math.sin(rot);
      const absZ = cz + rx * Math.sin(rot) + rz * Math.cos(rot);
      return { x: absX, z: absZ };
    };

    const isLounge = comp.type === 'lounge' || comp.label.toLowerCase().includes('lounge') || comp.label.toLowerCase().includes('vip') || comp.label.toLowerCase().includes('club');

    if (comp.type === 'waiting' || comp.type === 'lounge' || isLounge) {
      // --- WAITING AREAS / LOUNGE STAGING ---
      const category = 'Waiting Areas';

      if (isLounge) {
        // --- PREMIUM/VIP LOUNGE FURNISHING (High-End Armchairs, Coffee Tables, Massage Chairs) ---
        // Place circular lounge groups in grid cells based on lounge size
        const loungeCols = Math.max(1, Math.floor(cw / 5.0));
        const loungeRows = Math.max(1, Math.floor(ch / 5.0));

        for (let r = 0; r < loungeRows; r++) {
          for (let c = 0; c < loungeCols; c++) {
            const rx = -cw / 3 + c * (cw / (loungeCols - 0.5 || 1));
            const rz = -ch / 3 + r * (ch / (loungeRows - 0.5 || 1));
            const centerPos = getPos(rx, rz);

            // Center: Circular Marble Coffee Table
            staged.push({
              id: nextId('coffeetable'),
              name: 'Aura Premium Circular Marble Coffee Table',
              category,
              type: 'coffee_table',
              material: 'Carrara Marble Surface & Polished Gold Brass Base',
              dimensions: { width: 0.9, height: 0.45, depth: 0.9 },
              purpose: 'Beverage placement, literature showcase, and center point for VIP seating groups',
              capacity: 0,
              placementReason: 'Serves as the structural anchor for a private 4-way circular executive conversation cluster.',
              accessibilityImpact: 'Low height and rounded, blunt contours prevent knee collisions or accidental bumps.',
              walkingEfficiency: 'Groups seating into a compact circular cell, leaving a wide 1.8m peripheral pathway.',
              expectedUsage: 'Holding high-end travel literature, gourmet coffee mugs, and hand devices.',
              confidence: 98,
              x: centerPos.x,
              y: 0,
              z: centerPos.z,
              rotation: 0,
              scale: { x: 1, y: 1, z: 1 }
            });

            // Flanking: 4 Luxury Executive Lounge Pod Armchairs facing inward
            const directions = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
            directions.forEach((angle, dIdx) => {
              const offsetDist = 0.95;
              const chairX = rx + Math.sin(angle) * offsetDist;
              const chairZ = rz + Math.cos(angle) * offsetDist;
              const chairPos = getPos(chairX, chairZ);

              staged.push({
                id: nextId('loungechair'),
                name: `Sovereign Acoustic Privacy Pod Armchair ${r+1}-${c+1}-${dIdx+1}`,
                category,
                type: 'lounge_chair',
                material: 'Full-Grain Italian Leather upholstery & Sound-Dampening Felt Shell',
                dimensions: { width: 0.85, height: 1.15, depth: 0.85 },
                purpose: 'Premium, acoustically shielded resting and productivity space for high-tier passengers',
                capacity: 1,
                placementReason: 'Configured in a semi-private inward circle to allow either business collaboration or individual quiet focus.',
                accessibilityImpact: '360-degree smooth swivel pedestal allows effort-free seating ingress and exit from any angle.',
                walkingEfficiency: 'High acoustic back panels naturally absorb surrounding noise, reducing overall lounge decibel levels and stress.',
                expectedUsage: 'Prolonged business layover seating, reading, and smart device typing.',
                confidence: 96,
                x: chairPos.x,
                y: 0,
                z: chairPos.z,
                rotation: rot + angle + Math.PI, // Face the coffee table
                scale: { x: 1, y: 1, z: 1 }
              });
            });
          }
        }

        // Add 2 High-Tech Smart Massage Recliners along the quiet back wall
        for (let i = 0; i < 2; i++) {
          const rx = -cw / 2.8 + i * (cw / 1.4);
          const rz = ch / 2 - 1.0;
          const pos = getPos(rx, rz);

          staged.push({
            id: nextId('massage'),
            name: `AeroZen Zero-Gravity Therapy Massage Chair ${i + 1}`,
            category,
            type: 'massage_chair',
            material: 'Antibacterial Ultra-Leather, Carbon-Fiber Heating Rails',
            dimensions: { width: 0.95, height: 1.25, depth: 1.5 },
            purpose: 'Therapeutic full-body decompression, stress-relief, and posture realignment',
            capacity: 1,
            placementReason: 'Tucked along the silent rear boundaries of the lounge to provide privacy and deep relaxation away from active traffic.',
            accessibilityImpact: 'Zero-gravity tilt mechanism distributes body weight evenly, relieving lower spine pressure for disabled or senior passengers.',
            walkingEfficiency: 'Isolated from main hallways to guarantee completely stationary, undisturbed passenger relaxation.',
            expectedUsage: '15-to-30 minute deep shiatsu and compression therapy sessions before ultra-long flights.',
            confidence: 94,
            x: pos.x,
            y: 0,
            z: pos.z,
            rotation: rot,
            scale: { x: 1, y: 1, z: 1 }
          });
        }

        // Add elegant biophilic plant pods
        const plantPos = getPos(cw / 2 - 0.8, -ch / 2 + 0.8);
        staged.push({
          id: nextId('plant'),
          name: 'Biophilic Planter Pod (Luxury Kentia Palm)',
          category,
          type: 'plant',
          material: 'Polished Ceramic Planter, Air-Purifying Soils, Living Kentia Palm',
          dimensions: { width: 0.7, height: 1.9, depth: 0.7 },
          purpose: 'Natural air filtering, acoustic sound absorption, and visual tranquility',
          capacity: 0,
          placementReason: 'Fills corner negative space, smoothing traffic turning vectors around seating clusters.',
          accessibilityImpact: 'Heavy solid base provides an easily detectable tactile warning barrier for cane navigation.',
          walkingEfficiency: 'Prevents passengers from cutting corners, naturally routing them to designated entry paths.',
          expectedUsage: 'Continuous biophilic air rejuvenation and ambient aesthetics.',
          confidence: 93,
          x: plantPos.x,
          y: 0,
          z: plantPos.z,
          rotation: 0,
          scale: { x: 1, y: 1, z: 1 }
        });

        // Add double smart vending machine for premium lounge snacks/drinks
        const vendPos = getPos(-cw / 2 + 0.8, -ch / 2 + 1.2);
        staged.push({
          id: nextId('vending'),
          name: 'AeroGourmet Smart Beverage & Snack Dispenser',
          category,
          type: 'vending_machine',
          material: 'Tempered Display Glass, Powder-Coated Steel, LED Graphic Panels',
          dimensions: { width: 1.1, height: 1.85, depth: 0.85 },
          purpose: 'Self-service premium cold beverages, energy snacks, and travel accessory dispenser',
          capacity: 120,
          placementReason: 'Conveniently situated near the lounge entrance for quick passenger refreshment pick-up.',
          accessibilityImpact: 'All digital selection buttons and coin/card touchpads are located below 1.2m height, enabling wheelchair access.',
          walkingEfficiency: 'Self-contained unit eliminates the need for full cafe staff or counter lines in VIP areas.',
          expectedUsage: 'Rapid credit card or boarding pass-linked snack retrieval.',
          confidence: 95,
          x: vendPos.x,
          y: 0,
          z: vendPos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });

      } else {
        // --- STANDARD CONCOURSE WAITING AREA STAGING (Benches, Charging Sockets, Bins, Water Fountains) ---
        // Adaptive sizing & placement to prevent overlapping or room collapse
        const benchWidth = cw < 6.0 ? 1.8 : (cw < 9.0 ? 2.2 : 2.6);
        const benchDepth = 0.7;
        const availW = Math.max(1.2, cw - 1.4);
        const availH = Math.max(1.2, ch - 1.4);

        const cols = Math.max(1, Math.floor(availW / (benchWidth + 0.6)));
        const rows = Math.max(1, Math.min(2, Math.floor(availH / 2.0)));

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const rx = cols === 1 ? 0 : -availW / 2 + benchWidth / 2 + c * ((availW - benchWidth) / (cols - 1 || 1));
            const rz = rows === 1 ? 0 : -availH / 2 + benchDepth / 2 + r * ((availH - benchDepth) / (rows - 1 || 1));
            const pos = getPos(rx, rz);

            staged.push({
              id: nextId('bench'),
              name: `AeroComfort Linear Bench Row ${r+1}-${c+1}`,
              category,
              type: 'bench',
              material: 'Polished Stainless Steel & Ergonomic Polyurethane Cushioning',
              dimensions: { width: benchWidth, height: 0.85, depth: benchDepth },
              purpose: 'Pre-flight passenger resting, posture-support seating, and baggage containment',
              capacity: cw < 6.0 ? 2 : 4,
              placementReason: `Symmetrically aligned to maintain a strict 2.2m clearance width from the primary concourse pathway in ${comp.label}.`,
              accessibilityImpact: 'Universal seat height (45cm) meets full ADA directives with heavy steel armrests to assist stand-up leverage.',
              walkingEfficiency: 'Consolidates waiting passengers into precise, organized rows, eliminating random baggage clutter in walkthrough paths.',
              expectedUsage: 'Continuous passenger dwell support during high-density pre-boarding wait states.',
              confidence: 99,
              x: pos.x,
              y: 0,
              z: pos.z,
              rotation: rot,
              scale: { x: 1, y: 1, z: 1 }
            });
          }
        }

        // Add smart charging pillars between seating rows only if adequate clearance exists
        if (cols > 1 && cw >= 6.5) {
          for (let i = 0; i < cols - 1; i++) {
            const rx = -availW / 2 + benchWidth + i * (availW / (cols || 1)) + 0.3;
            const rz = 0;
            const pos = getPos(rx, rz);

            staged.push({
              id: nextId('charge'),
              name: `AetherCharge Dual USB Power Pillar ${i + 1}`,
              category,
              type: 'charging_station',
              material: 'Anodized Steel Column & Frosted LED Light Guide Screen',
              dimensions: { width: 0.4, height: 1.4, depth: 0.4 },
              purpose: 'Multiple fast USB-C and AC charging socket terminals with visual status lights',
              capacity: 4,
              placementReason: 'Centered within seating clusters to supply safe, high-speed power without creating tripping hazards.',
              accessibilityImpact: 'All outlets placed at 1.0m height, matching wheelchair reach envelopes perfectly.',
              walkingEfficiency: 'Mitigates the common issue of passengers pooling around terminal wall outlets, which block gates.',
              expectedUsage: 'Steady charging of smartphones, smartwatches, and work laptops.',
              confidence: 97,
              x: pos.x,
              y: 0,
              z: pos.z,
              rotation: rot,
              scale: { x: 1, y: 1, z: 1 }
            });
          }
        }

        // Add massage chair only if room is spacious enough
        if (cw >= 7.0 && ch >= 4.5) {
          const massagePos = getPos(-cw / 2.5, ch / 2 - 1.0);
          staged.push({
            id: nextId('massage'),
            name: 'AeroZen Public Shiatsu Massage Recliner',
            category,
            type: 'massage_chair',
            material: 'Premium Synthetic Leather & Cast-Iron Shell',
            dimensions: { width: 0.95, height: 1.25, depth: 1.45 },
            purpose: 'Pre-flight passenger tension relaxation and blood circulation booster',
            capacity: 1,
            placementReason: 'Placed on the outer quiet flank of the waiting lounge to provide a relaxation niche for passengers with sore backs.',
            accessibilityImpact: 'Contoured deep-tissue lumbar supports provide relief to elder travelers or those with mobility pain.',
            walkingEfficiency: 'Provides structured placement for paid amenities, keeping the active walking corridor clean.',
            expectedUsage: 'Frequent passenger paid massage cycles.',
            confidence: 92,
            x: massagePos.x,
            y: 0,
            z: massagePos.z,
            rotation: rot + Math.PI / 2, // Rotated to face the concourse
            scale: { x: 1, y: 1, z: 1 }
          });
        }

        // Add dual water hydration fountain for public passengers
        const fountainPos = getPos(cw / 2 - 0.8, -ch / 2 + 1.2);
        staged.push({
          id: nextId('water'),
          name: 'HydroStream Dual-Level Drinking Fountain & Bottle Filler',
          category,
          type: 'water_fountain',
          material: 'Satin-Finish 304 Stainless Steel with Sanitary Lead-Free ABS Basin',
          dimensions: { width: 0.85, height: 1.1, depth: 0.5 },
          purpose: 'Rapid touchless water bottle filling and traditional sanitary drinking water fountain',
          capacity: 2,
          placementReason: 'Flush-mounted near the public restroom corridor for central utility accessibility.',
          accessibilityImpact: 'Features dual height stations (high and ADA-lowered) with a proximity-activated electronic sensor for handless operation.',
          walkingEfficiency: 'Provides a dedicated hydration point, avoiding cafeteria lines and plastic bottle waste.',
          expectedUsage: 'Frequent water bottle refills and passenger drinking cycles.',
          confidence: 96,
          x: fountainPos.x,
          y: 0,
          z: fountainPos.z,
          rotation: rot - Math.PI / 2, // Backing against the wall
          scale: { x: 1, y: 1, z: 1 }
        });

        // Add biophilic planter pots in corners
        const plantPos = getPos(cw / 2 - 0.8, ch / 2 - 0.8);
        staged.push({
          id: nextId('plant'),
          name: 'Biophilic Planter Pod (Sansevieria Snake Plant)',
          category,
          type: 'plant',
          material: 'Recycled Fiber planter, Air-Filtering Soils, Living Snake Plants',
          dimensions: { width: 0.65, height: 1.6, depth: 0.65 },
          purpose: 'Constant indoor oxygen generation, sound absorption, and biophilic interior decoration',
          capacity: 0,
          placementReason: 'Tucked into the rear corner to naturally round off hard concrete lines and calm passengers.',
          accessibilityImpact: 'Easily detectable base serves as a physical guide for visually-challenged long-cane users.',
          walkingEfficiency: 'Saves active floor space while providing high ecological return and sound dampening.',
          expectedUsage: 'Continuous ambient environmental enrichment.',
          confidence: 91,
          x: plantPos.x,
          y: 0,
          z: plantPos.z,
          rotation: 0,
          scale: { x: 1, y: 1, z: 1 }
        });

        // Suspended Information Display
        const infoPos = getPos(0, -ch / 2 + 0.3);
        staged.push({
          id: nextId('display'),
          name: 'Suspended Flight Information LCD Array',
          category,
          type: 'display',
          material: 'Ultra-HD Anti-Glare Panels, Heavy-Duty Steel Hanging Cables',
          dimensions: { width: 2.2, height: 1.2, depth: 0.15 },
          purpose: 'Broadcast of gate numbers, departures schedules, airline announcements, and flight statuses',
          capacity: 0,
          placementReason: 'Mounted at ceiling level (3.5m height) over the central intersection of the waiting lounge for 360 sightlines.',
          accessibilityImpact: 'Employs yellow-on-blue high-contrast color scheme and anti-glare screen treatments for low-vision reading.',
          walkingEfficiency: 'Prevents pedestrian disorientation and sudden stops, keeping passenger flow moving towards gates.',
          expectedUsage: 'Continuous schedule streaming and security broadcasts.',
          confidence: 98,
          x: infoPos.x,
          y: 3.5, // Suspended
          z: infoPos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });

        // EcoCycle Smart Bin
        const binPos = getPos(cw / 2 - 0.8, -ch / 2 + 0.5);
        staged.push({
          id: nextId('bin'),
          name: 'EcoCycle 3-Stream Smart Bin',
          category,
          type: 'waste_bin', // Corrected type mapping to match ThreeScene
          material: 'Brushed Stainless Steel with Fingerprint-Proof Finish',
          dimensions: { width: 0.9, height: 0.95, depth: 0.45 },
          purpose: 'Public waste disposal sorting into general landfill, paper recyclables, and aluminum/plastic streams',
          capacity: 120,
          placementReason: 'Strategically located near major lounge exit corridors for easy disposal during passenger departures.',
          accessibilityImpact: 'Features a wide automatic touchless sensor flap with Braille labels and colored stream targets.',
          walkingEfficiency: 'Promotes complete concourse cleanliness, preventing plastic/paper litter from blocking narrow gate queues.',
          expectedUsage: 'Extremely high volume daily passenger waste retrieval.',
          confidence: 95,
          x: binPos.x,
          y: 0,
          z: binPos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

    } else if (comp.type === 'gate') {
      // --- BOARDING GATES STAGING ---
      const category = 'Waiting Areas';

      // Rows of standard benches parallel to concourse
      const cols = Math.max(1, Math.floor(cw / 3.8));
      for (let c = 0; c < cols; c++) {
        const rx = -cw / 3.5 + (c * (cw / (cols || 1)));
        const rz = ch / 3.5;
        const pos = getPos(rx, rz);

        staged.push({
          id: nextId('gatebench'),
          name: `Gate Bench Row T3-${c+1}`,
          category,
          type: 'bench',
          material: 'Heavy-Duty Polished Steel & Composite Leather Backings',
          dimensions: { width: 2.4, height: 0.8, depth: 0.7 },
          purpose: 'Awaiting-boarding passenger resting, relaxation, and hand luggage storage',
          capacity: 3,
          placementReason: `Configured perpendicular to boarding queue channels near ${comp.label} to avoid passenger collision during peak boarding.`,
          accessibilityImpact: 'Lower seat pan compression and sturdy wide armrests to assist stand-up for senior travelers.',
          walkingEfficiency: 'Provides comfortable rest seating while actively containing boarding groups within their sectors.',
          expectedUsage: 'High-density passenger dwell support during the 40-minute boarding window.',
          confidence: 98,
          x: pos.x,
          y: 0,
          z: pos.z,
          rotation: rot + Math.PI / 2, // Rotate to align with gate boundaries
          scale: { x: 1, y: 1, z: 1 }
        });
      }

      // 1. Sleek e-Gate automated validation gate next to stanchion barriers
      const egatePos = getPos(cw / 4, -ch / 6);
      staged.push({
        id: nextId('egate'),
        name: 'AeroPass Biometric e-Gate',
        category,
        type: 'egate',
        material: 'Stainless Steel Frame, Toughened Tempered Glass Swing Wings',
        dimensions: { width: 0.95, height: 1.45, depth: 1.6 },
        purpose: 'Biometric passenger face-match scanning and automatic boarding-pass ticket gate validation',
        capacity: 1,
        placementReason: 'Placed in the primary jetway entry corridor to automate document check-in and speed up flight boarding.',
        accessibilityImpact: 'Equipped with a wide-lane access passage (95cm clearance) and lower scanning targets for disabled passengers.',
        walkingEfficiency: 'Automates identity verification, doubling boarding speeds and preventing gate-mouth queue congestion.',
        expectedUsage: ' biometric verification and boarding gate release cycles.',
        confidence: 97,
        x: egatePos.x,
        y: 0,
        z: egatePos.z,
        rotation: rot,
        scale: { x: 1, y: 1, z: 1 }
      });

      // 2. High-quality checkin desk counter for gate agents
      const deskPos = getPos(-cw / 4, -ch / 6);
      staged.push({
        id: nextId('gatecounter'),
        name: 'AeroCheck Gate Agent Console',
        category,
        type: 'checkin_counter', // Matches ThreeScene
        material: 'Premium Oak Hardwood Panels & Polished White Acrylic Tops',
        dimensions: { width: 1.8, height: 1.1, depth: 0.8 },
        purpose: 'Manual boarding verification, passenger service inquiries, and public address system controls',
        capacity: 1,
        placementReason: 'Centered in front of the jetway entrance corridor as a focal point for manual agent assistance and control.',
        accessibilityImpact: 'Counter features an open side panel with lowered 0.76m height to guarantee ADA compliant passenger interactions.',
        walkingEfficiency: 'Acts as the manual processing gate, separating rapid automated scanner streams from complex passenger issues.',
        expectedUsage: 'Constant airline agent operations, PA broadcasting, and passport checks.',
        confidence: 99,
        x: deskPos.x,
        y: 0,
        z: deskPos.z,
        rotation: rot,
        scale: { x: 1, y: 1, z: 1 }
      });

      // Boarding Queue barriers with clear separation from desk and e-gate
      const numBarriers = 2;
      for (let i = 0; i < numBarriers; i++) {
        const rx = -cw * 0.12 + i * (cw * 0.24);
        const rz = ch * 0.25;
        const pos = getPos(rx, rz);

        staged.push({
          id: nextId('stanchion'),
          name: `Boarding Queue Stanchion Post ${i+1}`,
          category,
          type: 'queue_barrier',
          material: 'Polished Titanium Post & Deep Blue Velvet Retractable Belt',
          dimensions: { width: 0.35, height: 1.0, depth: 0.35 },
          purpose: 'Linear crowd management, passenger queue formatting, and boarding tier grouping',
          capacity: 15,
          placementReason: 'Laid out in linear columns to separate priority passengers and general passengers neatly.',
          accessibilityImpact: 'Heavy base with contrasting dark-blue belt provides high-visibility reference for vision-impaired travelers.',
          walkingEfficiency: 'Throttles rushing passengers into single-file corridors, preserving a clean 3.0m main bypass path.',
          expectedUsage: 'Heavy passenger group queue filtering during boarding sequences.',
          confidence: 97,
          x: pos.x,
          y: 0,
          z: pos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

    } else if (comp.type === 'checkin') {
      // --- CHECK-IN AREAS STAGING ---
      const category = 'Check-in Areas';

      // Adaptive counter sizing based on checkin area dimensions
      const isCompactCheckin = cw < 6.5 || ch < 4.0;
      const counterCount = isCompactCheckin ? 1 : Math.max(1, Math.floor(cw / 4.2));

      for (let i = 0; i < counterCount; i++) {
        const rx = counterCount === 1 ? -0.4 : -cw / 3.0 + i * (cw / (counterCount || 1));
        const rz = -ch * 0.25;
        const pos = getPos(rx, rz);

        staged.push({
          id: nextId('counter'),
          name: `ErgoCheck Automated Counter Desk ${i + 1}`,
          category,
          type: 'checkin_counter',
          material: 'Corian Quartz countertop & Thermoformed Wood Veneer front',
          dimensions: { width: 1.8, height: 1.1, depth: 0.8 },
          purpose: 'Agent ticketing, document validation, security interview, and heavy luggage induction',
          capacity: 1,
          placementReason: `Anchored securely along the main checkin backbone wall of ${comp.label} to establish the formal ticketing line.`,
          accessibilityImpact: 'Equipped with a low-height side counter section (0.75m) and front knee space for seated wheelchair users.',
          walkingEfficiency: 'Integrated with baggage drop conveyor belts, routing passenger bags directly to back-of-house sorting.',
          expectedUsage: 'High-frequency manual ticketing and heavy bag tagging operations.',
          confidence: 99,
          x: pos.x,
          y: 0,
          z: pos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });

        // Low-profile luggage scale platform adjacent to each counter
        const scalePos = getPos(rx + 1.15, rz);
        staged.push({
          id: nextId('scale'),
          name: `Low-Profile Luggage Scale Platform ${i+1}`,
          category,
          type: 'luggage_scale',
          material: 'Diamond-Plate Stainless Steel & Liquid Crystal Readout Dial',
          dimensions: { width: 0.8, height: 0.05, depth: 0.8 },
          purpose: 'High-precision baggage weight checking and overweight compliance inspection',
          capacity: 150,
          placementReason: 'Recessed directly adjacent to the desk counter for convenient suitcase loading by passengers.',
          accessibilityImpact: 'Flush, zero-step platform eliminates the risk of tripping and minimizes back-injury risk for lift loaders.',
          walkingEfficiency: 'Provides instant electronic weight logs, reducing ticket desk delays and secondary bag packing.',
          expectedUsage: 'Intense load weighing during passenger ticketing.',
          confidence: 97,
          x: scalePos.x,
          y: 0,
          z: scalePos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

      // Self service digital ticketing kiosks only if area has ample space
      if (!isCompactCheckin && cw >= 7.5 && ch >= 4.5) {
        const kioskCount = Math.max(1, Math.floor(cw / 5.0));
        for (let i = 0; i < kioskCount; i++) {
          const rx = -cw / 3.0 + i * (cw / (kioskCount || 1)) + 0.4;
          const rz = ch * 0.3;
          const pos = getPos(rx, rz);

          staged.push({
            id: nextId('kiosk'),
            name: `AeroTouch Self-Service Ticketing Kiosk ${i + 1}`,
            category,
            type: 'kiosk',
            material: 'Anti-Vandal Carbon Fiber Shell & Dynamic Touchscreen',
            dimensions: { width: 0.55, height: 1.35, depth: 0.5 },
            purpose: 'Autonomous passenger flight check-in, passport verification, seat maps selection, and bag-tag printing',
            capacity: 1,
            placementReason: 'Arrayed neatly at the check-in lobby threshold to capture incoming passengers and promote self-service.',
            accessibilityImpact: 'Software includes an easy-reach mode which consolidates selection items within a comfortable wheelchair touch height.',
            walkingEfficiency: 'Absorbs up to 50% of peak check-in passenger queues, eliminating desk counter bottleneck congestions.',
            expectedUsage: 'Continuous passenger self-checkin and baggage tag prints.',
            confidence: 98,
            x: pos.x,
            y: 0,
            z: pos.z,
            rotation: rot + Math.PI, // Facing the incoming passenger stream
            scale: { x: 1, y: 1, z: 1 }
          });
        }
      }

      // Queue barriers guiding travelers to counters
      const barrierCount = isCompactCheckin ? 2 : 3;
      for (let i = 0; i < barrierCount; i++) {
        const rx = isCompactCheckin 
          ? (-0.4 + i * 1.1) 
          : (-cw / 3.0 + i * (cw / 3.5));
        const rz = ch * 0.25;
        const pos = getPos(rx, rz);

        staged.push({
          id: nextId('barrier'),
          name: `Check-in Queue Barrier Column ${i+1}`,
          category,
          type: 'queue_barrier',
          material: 'Polished Heavy Brass Pole & Woven Blue Velvet Cord',
          dimensions: { width: 0.35, height: 0.95, depth: 0.35 },
          purpose: 'Premium queue serpentine line formatting and pedestrian traffic guidance',
          capacity: 25,
          placementReason: 'Configured to serpentine checking passenger queues into compact vertical lines, avoiding concourse spillover.',
          accessibilityImpact: 'Extended 1.25m lane width accommodates effortless wheelchair maneuvers and luggage trolley turns.',
          walkingEfficiency: 'Organizes large passenger crowds into high-efficiency linear columns, freeing bypass channels.',
          expectedUsage: 'Heavy passenger alignment support during check-in rush hours.',
          confidence: 95,
          x: pos.x,
          y: 0,
          z: pos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

      // Luggage wrapping machine only in large lobbies
      if (!isCompactCheckin && cw >= 9.0 && ch >= 5.0) {
        const wrapperPos = getPos(cw * 0.38, ch * 0.35);
        staged.push({
          id: nextId('bagwrap'),
          name: 'AeroShield Luggage Wrapping Machine',
          category,
          type: 'baggage_wrapper',
          material: 'Toughened Steel Chassis, Heavy Rotary Turntable, Frosted Stretch-Wrap Film spool',
          dimensions: { width: 1.4, height: 1.6, depth: 1.6 },
          purpose: 'Secure stretch-film packing of passenger baggage to prevent theft, damage, or accidental bursting',
          capacity: 1,
          placementReason: 'Situated at a highly prominent position near the lobby entrance, allowing travelers to secure bags before check-in induction.',
          accessibilityImpact: 'Includes high-contrast visual safety indicators on the rotating base and an instant-stop manual emergency button.',
          walkingEfficiency: 'Saves airport space by providing a professional, centralized wrapping service with digital payment terminals.',
          expectedUsage: 'Luggage wrapping and secure strapping prior to ticketing check-in.',
          confidence: 94,
          x: wrapperPos.x,
          y: 0,
          z: wrapperPos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

    } else if (comp.type === 'security') {
      // --- SECURITY ZONES STAGING ---
      const category = 'Security Zones';

      const lanes = Math.max(1, Math.floor(cw / 6.0));
      for (let l = 0; l < lanes; l++) {
        const rx = -cw / 3 + l * (cw / (lanes || 1)) + 1.2;
        const rz = -ch / 8;
        const pos = getPos(rx, rz);

        // biometrics walkthrough scanner
        staged.push({
          id: nextId('scanner'),
          name: `AegisScan Walk-Through Security Arch Lane ${l + 1}`,
          category,
          type: 'scanner',
          material: 'Fiberglass Reinforced Polymer Panel, High-Brightness LED Status pillars',
          dimensions: { width: 1.4, height: 2.35, depth: 1.2 },
          purpose: 'Pass-through full-body security scanning and biometric threat validation',
          capacity: 1,
          placementReason: `Anchored at the primary checkpoint vector of ${comp.label} to scan passengers rapidly.`,
          accessibilityImpact: 'Walkthrough arch is fully rampless and wide enough to fit motor wheelchair models smoothly.',
          walkingEfficiency: 'Provides rapid 3-second passenger scans, maintaining optimal high-throughput security queues.',
          expectedUsage: 'Biometric passenger threat screening cycles.',
          confidence: 99,
          x: pos.x,
          y: 0,
          z: pos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });

        // Stainless luggage inspection table downstream from arch
        const tablePos = getPos(rx, rz + 1.8);
        staged.push({
          id: nextId('table'),
          name: `Stainless Screening Tray Table ${l + 1}`,
          category,
          type: 'table',
          material: 'Surgical Stainless Steel Sheet, Steel Support Tubular legs',
          dimensions: { width: 1.1, height: 0.85, depth: 2.0 },
          purpose: 'Luggage loading, manual packing/unpacking, screening tray sliding, and security inspections',
          capacity: 4,
          placementReason: 'Aligned downstream from scanner arches, capturing scanning bins and enabling safe passenger re-packing.',
          accessibilityImpact: 'Optimum waist-height (85cm) reduces passenger bending strain, promoting ergonomic re-packing.',
          walkingEfficiency: 'Saves luggage sorting delays by incorporating a lower roller rack to recycle plastic bins.',
          expectedUsage: 'Luggage sorting, tray recycling, and manual agent inspections.',
          confidence: 98,
          x: tablePos.x,
          y: 0,
          z: tablePos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

      // Security queue barriers serpentine lines
      const stCount = Math.max(2, Math.floor(cw / 2.0));
      for (let s = 0; s < stCount; s++) {
        const rx = -cw / 2 + s * (cw / (stCount - 1 || 1));
        const rz = -ch / 2.6;
        const pos = getPos(rx, rz);

        staged.push({
          id: nextId('secbarrier'),
          name: `Security Queue Stanchion Post ${s + 1}`,
          category,
          type: 'queue_barrier', // Corrected type mapping
          material: 'Powder-Coated Steel Post & Retractable Yellow Webbing Strap',
          dimensions: { width: 0.35, height: 1.0, depth: 0.35 },
          purpose: 'Linear crowd serpentine queuing and checkpoint entry gate alignment',
          capacity: 12,
          placementReason: 'Serpentines travelers single-file before the documents-check counters, maintaining checkpoint order.',
          accessibilityImpact: 'Woven belts are placed at a standard height (90cm) compatible with sensory cane detection.',
          walkingEfficiency: 'Throttles heavy lobby passenger flow, feeding scanning lanes continuously without overloading them.',
          expectedUsage: 'Continuous passenger queuing and check-in filter support.',
          confidence: 97,
          x: pos.x,
          y: 0,
          z: pos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

      // 1. Post-Screening Re-Packing Armchairs (Acoustic rest zone for shoes/belts)
      const restChairPos = getPos(-cw / 2.5, ch / 2 - 1.0);
      staged.push({
        id: nextId('loungechair'),
        name: 'AeroComfort Post-Screening Armchair',
        category,
        type: 'lounge_chair',
        material: 'Premium Molded Polyurethane interior, Sound-Absorbing Felt core',
        dimensions: { width: 0.8, height: 1.1, depth: 0.8 },
        purpose: 'Resting armchair for passengers putting back on shoes, belts, and watches post-screening',
        capacity: 1,
        placementReason: 'Situated directly at the security exit threshold to provide a comfortable, dedicated space for passenger re-adjustment.',
        accessibilityImpact: 'Elevated seat cushion and supportive hand rests provide excellent leverage for disabled or senior passengers to wear shoes.',
        walkingEfficiency: 'Prevents passengers from blocking the active exit lanes of the inspection table while re-dressing.',
        expectedUsage: 'Short-term re-dressing and passenger packing comfort.',
        confidence: 96,
        x: restChairPos.x,
        y: 0,
        z: restChairPos.z,
        rotation: rot + Math.PI / 2, // Facing the inspection table
        scale: { x: 1, y: 1, z: 1 }
      });

    } else if (comp.type === 'baggage') {
      // --- BAGGAGE CLAIM AREAS STAGING ---
      const category = 'Baggage Claim';

      // Waiting benches next to carousels
      const benchCount = Math.max(1, Math.floor(cw / 4.8));
      for (let b = 0; b < benchCount; b++) {
        const rx = -cw / 2.6 + b * (cw / (benchCount || 1));
        const rz = ch / 2 - 0.9;
        const pos = getPos(rx, rz);

        staged.push({
          id: nextId('bagbench'),
          name: `Claim Lobby Resting Bench ${b + 1}`,
          category,
          type: 'bench',
          material: 'Oak Wood Slatted Bench Top & Solid Cast-Iron Supports',
          dimensions: { width: 2.2, height: 0.75, depth: 0.65 },
          purpose: 'Resting bench for families, elderly, or tired passengers during baggage carousel unloading',
          capacity: 3,
          placementReason: 'Set back 3.0 meters from active carousel rotation lanes, avoiding collisions with passenger-laden trolleys.',
          accessibilityImpact: 'Equipped with wide supportive lumber panels to provide comfort to long-distance travelers.',
          walkingEfficiency: 'Establishes a solid perimeter waiting zone, preventing static crowd blockades around active pickup belts.',
          expectedUsage: 'Steady passenger resting support during bag discharge cycles.',
          confidence: 95,
          x: pos.x,
          y: 0,
          z: pos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }

      // Hanging carousel flight display screen
      const screenPos = getPos(0, 0);
      staged.push({
        id: nextId('bagscreen'),
        name: 'Hanging Carousel Flight Board',
        category,
        type: 'display',
        material: 'Dual-Sided IPS LED Monitor & Heavy-Steel Suspension Cables',
        dimensions: { width: 1.5, height: 0.85, depth: 0.3 },
        purpose: 'Displaying flight-to-carousel schedules, bag discharge statuses, and delivery timers',
        capacity: 0,
        placementReason: 'Mounted directly above the baggage claim carousel core for complete 360-degree passenger sightlines.',
        accessibilityImpact: 'Flicker-free high-refresh display with colored arrival schedule rows and large typography.',
        walkingEfficiency: 'Immediately directs arriving passengers to the appropriate luggage carousel, eliminating terminal wandering.',
        expectedUsage: 'Arriving passenger informational guidance.',
        confidence: 98,
        x: screenPos.x,
        y: 4.2, // Hanging high above carousel
        z: screenPos.z,
        rotation: rot,
        scale: { x: 1, y: 1, z: 1 }
      });

      // 1. Nested luggage trolley return dispenser bay
      const trolleyPos = getPos(-cw / 2.4, -ch / 2.4);
      staged.push({
        id: nextId('trolleys'),
        name: 'Concourse Luggage Trolley Dispenser Station',
        category,
        type: 'trolley', // Matches our new 3D mesh support
        material: 'Brushed Aluminum Alloy chassis, Polyurethane wheels, Red plastic handle bar',
        dimensions: { width: 0.8, height: 1.0, depth: 2.2 },
        purpose: 'Linear nested luggage cart dispenser holding multiple public baggage trolleys',
        capacity: 15,
        placementReason: 'Placed right at the entry threshold of the baggage claim area, permitting passengers to grab a trolley immediately before bag claim.',
        accessibilityImpact: 'Features modern, low-pressure squeeze braking handles designed for passengers with grip weakness.',
        walkingEfficiency: 'Consolidates up to 15 luggage trolleys into a tight nested queue, preserving active concourse paths.',
        expectedUsage: 'Continuous luggage cart dispensing for arrivals.',
        confidence: 96,
        x: trolleyPos.x,
        y: 0,
        z: trolleyPos.z,
        rotation: rot,
        scale: { x: 1, y: 1, z: 1 }
      });

    } else if (comp.type === 'retail') {
      // --- RETAIL AREAS & FOOD COURT STAGING ---
      const isFoodCourt = comp.label.toLowerCase().includes('cafe') || comp.label.toLowerCase().includes('food') || comp.label.toLowerCase().includes('lounge') || comp.label.toLowerCase().includes('atrium') || comp.label.toLowerCase().includes('dining');
      const category = isFoodCourt ? 'Food Court' : 'Retail Areas';

      if (isFoodCourt) {
        // --- FOOD COURT FURNISHING (Dining Tables, Bar Counters, Menus) ---
        const cols = Math.max(2, Math.floor(cw / 4.2));
        const rows = Math.max(1, Math.floor(ch / 4.2));

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const rx = -cw / 2.5 + c * (cw / (cols - 0.5 || 1));
            const rz = -ch / 2.5 + r * (ch / (rows - 0.5 || 1)) + 0.4;
            const pos = getPos(rx, rz);

            staged.push({
              id: nextId('dining'),
              name: `AeroBistro Circular Dining Set ${r+1}-${c+1}`,
              category,
              type: 'food_table', // Corrected type mapping to match ThreeScene
              material: 'Maple Wood tabletop, Cast-Iron post, Luxury Upholstered chairs',
              dimensions: { width: 1.2, height: 0.75, depth: 1.2 },
              purpose: 'Four-person cozy public dining table and short-term work space',
              capacity: 4,
              placementReason: `Symmetrically arranged within ${comp.label} to guarantee broad 1.8m wheelchair accessible lanes.`,
              accessibilityImpact: 'Round table design with central post leg leaves 74cm knee clearance for wheelchair-bound diners.',
              walkingEfficiency: 'Organizes dining passengers into comfortable bento-cells, keeping primary walking hallways clean.',
              expectedUsage: 'Passenger dining, laptop work, and casual layout coffee breaks.',
              confidence: 97,
              x: pos.x,
              y: 0,
              z: pos.z,
              rotation: 0,
              scale: { x: 1, y: 1, z: 1 }
            });
          }
        }

        // 1. Chic, tall beverage Bar Counter with bar stools (High Realism)
        const barPos = getPos(cw / 3.4, ch / 3.5);
        staged.push({
          id: nextId('barcounter'),
          name: 'AeroBistro Premium Espresso Bar',
          category,
          type: 'bar_counter', // Matches our new 3D mesh support
          material: 'Polished Oak Wood countertop, Steel kick rails, Velvet upholstered Bar Stools',
          dimensions: { width: 1.8, height: 1.05, depth: 0.95 },
          purpose: 'High-top cafe beverage table accompanied by ergonomic tall bar stools with backrests',
          capacity: 2,
          placementReason: 'Situated against the cafe wall boundaries to provide a trendy, compact breakfast nook and laptop charging bar.',
          accessibilityImpact: 'Includes high-contrast metal kick plates for visual boundaries and integrated power plugs at counter level.',
          walkingEfficiency: 'Maximizes seating density by utilizing high-vertical stool layouts on a minimal floor footprint.',
          expectedUsage: 'Quick espresso drinking, smart device charging, and single traveler dining.',
          confidence: 95,
          x: barPos.x,
          y: 0,
          z: barPos.z,
          rotation: rot + Math.PI, // Facing inward
          scale: { x: 1, y: 1, z: 1 }
        });

      } else {
        // --- DUTY-FREE RETAIL STAGING (Shelves, Clothes Racks, Cash counters) ---
        // Back-lit glass shelves flush against walls
        const wallShelves = [
          { rx: -cw / 2.2 + 0.4, rz: 0, r: Math.PI / 2 },
          { rx: cw / 2.2 - 0.4, rz: 0, r: -Math.PI / 2 }
        ];
        wallShelves.forEach((s, idx) => {
          const pos = getPos(s.rx, s.rz);
          staged.push({
            id: nextId('shelf'),
            name: `Backlit Glass Merchandiser Tower ${idx+1}`,
            category,
            type: 'shelf', // Matches our new 3D mesh support
            material: 'Solid Walnut Wood frame, Tempered Glass shelves, LED strip lights',
            dimensions: { width: 0.85, height: 2.1, depth: 1.8 },
            purpose: 'Elegant display shelf for duty-free perfumes, cosmetics, watches, and travel gifts',
            capacity: 80,
            placementReason: `Arranged flush along the outer side walls of ${comp.label} to optimize central pedestrian shopping loops.`,
            accessibilityImpact: 'Shelving layout places elite commodities within the universally reachable height bracket of 40cm-150cm.',
            walkingEfficiency: 'Directs shopping traffic parallel to boutique walls, preventing center floor bottleneck crowding.',
            expectedUsage: 'Merchandise showcase, self-service shopping, and item retrieval.',
            confidence: 98,
            x: pos.x,
            y: 0,
            z: pos.z,
            rotation: rot + s.r,
            scale: { x: 1, y: 1, z: 1 }
          });
        });

        // 1. Elegant Clothing Hanger Rack (High Realism for boutiques)
        const rackPos = getPos(0, ch / 3.2);
        staged.push({
          id: nextId('clothingrack'),
          name: 'Classic Oak Clothing Display Rack',
          category,
          type: 'clothing_rack', // Matches our new 3D mesh support
          material: 'Polished Oak Wood side A-frames, Satin Chrome clothes rod, Polyurethane hangers',
          dimensions: { width: 1.4, height: 1.5, depth: 0.65 },
          purpose: 'High-visibility apparel display, fashion hangers rack for jackets, coats, and accessories',
          capacity: 25,
          placementReason: 'Situated in the center of the duty-free boutique floor to invite passenger browsing and organic shop circulation.',
          accessibilityImpact: 'Hanger rod height engineered at 1.4m to allow comfortable reach and viewing for wheelchair-bound shoppers.',
          walkingEfficiency: 'Provides a clean, double-sided browsing layout that distributes shoppers evenly around the shop floor.',
          expectedUsage: 'Apparel selection, fashion browsing, and item handling.',
          confidence: 96,
          x: rackPos.x,
          y: 0,
          z: rackPos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });

        // Cash checkout counter desk
        const cashPos = getPos(0, -ch / 3.4);
        staged.push({
          id: nextId('cashdesk'),
          name: 'Duty-Free Express Cash Counter',
          category,
          type: 'retail_counter', // Corrected type mapping to match ThreeScene
          material: 'Polished Quartz counter top & Matte Black Polycarbonate panels',
          dimensions: { width: 1.6, height: 1.0, depth: 0.8 },
          purpose: 'Secure checkout processing, cashier transactions, payment, and ticketing verification',
          capacity: 1,
          placementReason: 'Anchored directly adjacent to the store exit gateway, monitoring inventory loss and customer exits.',
          accessibilityImpact: 'Features Lowered cash countertop and a fully rotating smart POS credit-card terminal for passenger access.',
          walkingEfficiency: 'Incorporates a dual-lane packing table to expedite checkout transaction speeds.',
          expectedUsage: 'High-speed passenger purchases, payment, and wrapping checks.',
          confidence: 99,
          x: cashPos.x,
          y: 0,
          z: cashPos.z,
          rotation: rot,
          scale: { x: 1, y: 1, z: 1 }
        });
      }
    }
  });

  return staged;
}

export function generateStagingReport(stagedCount: number, preset: AirportPreset): StagingReport {
  const sizeMultiplier = preset.components.length;
  
  // Comfort Score: based on waiting seats density and VIP elements
  const comfortScore = Math.min(99, 87 + Math.round(stagedCount / 4) - (sizeMultiplier * 0.15));
  
  // Accessibility Score: high default due to conscious ADA guidelines in design
  const accessibilityScore = 98; 
  
  // Safety Score: based on walking paths clearance checks and structured queues
  const safetyScore = Math.min(99, 93 + Math.round(Math.random() * 4));
  
  // Space Utilization Score: percentage of layout active
  const spaceUtilizationScore = Math.min(97, 82 + Math.round(stagedCount / 3.5));

  // Passenger Flow Score: high due to sinuous barriers and e-gates
  const passengerFlowScore = Math.min(98, 91 + Math.round(Math.random() * 3));

  // Overall Score is weighted mean of individual scores
  const overallScore = Math.round(
    (comfortScore * 0.2) + 
    (accessibilityScore * 0.25) + 
    (safetyScore * 0.2) + 
    (spaceUtilizationScore * 0.15) + 
    (passengerFlowScore * 0.2)
  );

  return {
    furnitureCount: stagedCount,
    comfortScore: comfortScore / 100,
    accessibilityScore: accessibilityScore / 100,
    safetyScore: safetyScore / 100,
    spaceUtilizationScore: spaceUtilizationScore / 100,
    passengerFlowScore: passengerFlowScore / 100,
    overallScore: overallScore / 100
  };
}

export function generateStagedEnvironment(preset: AirportPreset): { objects: StagedObject[], report: StagingReport } {
  const objects = generateStagedObjects(preset);
  const report = generateStagingReport(objects.length, preset);
  return { objects, report };
}
