(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;
  const loader = window.GLTFLoader ? new window.GLTFLoader() : null;

  const cache = new Map();       // name -> Promise<THREE.Group>
  const animatedHandles = [];    // { group, spinY, bobAmp, bobSpeed, baseY }

  // Cycle 226: a transient load failure (tunnel, elevator, flaky
  // mobile data at game start) used to resolve null and stay in the
  // cache for the whole session, so the pet, a gear accessory or
  // the torii stayed invisible until reload even after the network
  // came back. Retry with backoff, wait for the online event when
  // offline instead of burning attempts, and evict the cache entry
  // after the final failure so a later mount tries again.
  /*ASSET-RETRY-CORE-START*/
  function assetRetryDecision(attempt, online) {
    if (attempt >= 2) return 'evict';
    if (!online) return 'wait-online';
    return attempt === 0 ? 2000 : 6000;
  }
  /*ASSET-RETRY-CORE-END*/

  function stylizeLoadedGltf(root) {
    const grad = Toon && Toon.getToonGradient ? Toon.getToonGradient() : null;
    root.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const src = child.material;
      const col = src.color ? src.color.clone() : new THREE.Color(0xffffff);
      const em = src.emissive ? src.emissive.clone() : new THREE.Color(0x000000);
      const emInt = typeof src.emissiveIntensity === 'number' ? src.emissiveIntensity : 0;

      // Cycle 70: loaded models join the same saturation budget as the
      // procedural town. A small desaturation keeps authored colours
      // recognisable without letting accessories out-shout the street.
      col.offsetHSL(0, -0.06, 0.01);
      if (src.metalness && src.metalness > 0.5) {
        col.offsetHSL(0, -0.03, 0.04);
      }

      // Cycle 74: glTF materials without an emissive factor still
      // report emissiveIntensity 1 (the three.js default) with a
      // black emissive colour, so the intensity alone misread every
      // authored model as self-lit and repainted it paper-grey
      // (the grey pet silhouette). Only a genuinely glowing emissive
      // colour counts as self-lit now.
      const emGlow = em.r + em.g + em.b;
      if (emInt >= 0.85 && emGlow > 0.35) {
        // Lanterns and sign bulbs stay self-lit, softened toward paper.
        child.material = new THREE.MeshBasicMaterial({
          color: em.clone().lerp(new THREE.Color(0xfff7e8), 0.25),
          map: src.map || null,
          transparent: !!src.transparent,
          opacity: typeof src.opacity === 'number' ? src.opacity : 1,
          side: src.side
        });
      } else {
        child.material = new THREE.MeshToonMaterial({
          color: col,
          map: src.map || null,
          vertexColors: !!src.vertexColors,
          gradientMap: grad,
          emissive: em,
          emissiveIntensity: emGlow > 0.02 ? emInt * 0.5 : 0,
          transparent: !!src.transparent,
          opacity: typeof src.opacity === 'number' ? src.opacity : 1,
          alphaTest: src.alphaTest || 0,
          side: src.side
        });
      }
      child.castShadow = false;
      child.receiveShadow = false;
    });
    return root;
  }

  function loadAsset(name) {
    if (!loader) return Promise.resolve(null);
    if (cache.has(name)) return cache.get(name);
    const url = `assets/models/${name}.glb`;
    const p = new Promise((resolve) => {
      const attemptLoad = (attempt) => {
        loader.load(
          url,
          (gltf) => {
            const styled = stylizeLoadedGltf(gltf.scene);
            resolve(styled);
          },
          undefined,
          (err) => {
            const online = typeof navigator === 'undefined'
              || navigator.onLine !== false;
            const decision = assetRetryDecision(attempt, online);
            if (decision === 'evict') {
              console.warn('[ShibuyaAssets] Failed to load', url, err);
              // Cycle 226: do not cache the failure for the session.
              if (cache.get(name) === p) cache.delete(name);
              resolve(null);
            } else if (decision === 'wait-online') {
              // Hold the promise (and the empty holder) until the
              // network returns, then retry the same attempt. The
              // mount .then still attaches the model when it lands.
              window.addEventListener('online', () => attemptLoad(attempt),
                { once: true });
            } else {
              setTimeout(() => attemptLoad(attempt + 1), decision);
            }
          }
        );
      };
      attemptLoad(0);
    });
    cache.set(name, p);
    return p;
  }

  function mount(name, parent, opts) {
    const o = opts || {};
    const holder = new THREE.Group();
    holder.position.set(o.x || 0, o.y || 0, o.z || 0);
    if (o.rotY) holder.rotation.y = o.rotY;
    if (o.rotX) holder.rotation.x = o.rotX;
    if (o.rotZ) holder.rotation.z = o.rotZ;
    const s = o.scale !== undefined ? o.scale : 1;
    holder.scale.setScalar(s);
    if (parent) parent.add(holder);

    if (o.spinY || o.bobAmp) {
      animatedHandles.push({
        group: holder,
        spinY: o.spinY || 0,
        bobAmp: o.bobAmp || 0,
        bobSpeed: o.bobSpeed || 2.2,
        baseY: o.y || 0,
        phase: Math.random() * Math.PI * 2
      });
    }

    loadAsset(name).then((template) => {
      if (!template) return;
      // Avoid attaching if holder was detached (e.g., cleared interior)
      if (parent && !holder.parent) return;
      const clone = template.clone(true);
      holder.add(clone);
    });

    return holder;
  }

  function update(dt, time) {
    for (let i = animatedHandles.length - 1; i >= 0; i--) {
      const h = animatedHandles[i];
      if (!h.group.parent) {
        animatedHandles.splice(i, 1);
        continue;
      }
      if (h.spinY) h.group.rotation.y += h.spinY * dt;
      if (h.bobAmp) h.group.position.y = h.baseY + Math.sin(time * h.bobSpeed + h.phase) * h.bobAmp;
    }
  }

  function preloadAll(names) {
    return Promise.all((names || []).map(loadAsset));
  }

  window.ShibuyaAssets = {
    loadAsset,
    mount,
    update,
    preloadAll,
    _assetRetryDecision: assetRetryDecision
  };
})();
