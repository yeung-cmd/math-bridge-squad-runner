let threePromise: Promise<any> | null = null;

export function loadThree(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).THREE) {
    return Promise.resolve((window as any).THREE);
  }
  if (threePromise) return threePromise;

  threePromise = new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Document not available'));
      return;
    }
    const existing = document.querySelector('script[data-shared-three="1"]') as HTMLScriptElement | null;
    if (existing) {
      if ((window as any).THREE) {
        resolve((window as any).THREE);
        return;
      }
      existing.addEventListener('load', () => resolve((window as any).THREE), { once: true });
      existing.addEventListener('error', () => {
        threePromise = null;
        reject(new Error('Failed to load Three.js'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = './vendor/three-r128.min.js';
    script.async = true;
    script.dataset.sharedThree = '1';
    script.onload = () => {
      if ((window as any).THREE) resolve((window as any).THREE);
      else {
        threePromise = null;
        reject(new Error('THREE global missing after script load'));
      }
    };
    script.onerror = () => {
      threePromise = null;
      reject(new Error('Failed to load ./vendor/three-r128.min.js'));
    };
    document.head.appendChild(script);
  });

  return threePromise;
}

export function createStudioEnvironment(THREE: any, renderer: any): { envMap: any; dispose: () => void } {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b162b);

    // 頂暖金燈、側冷藍光、底微亮面，提供 PBR 金屬與水晶高光反射
    const topPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe4a0, side: THREE.DoubleSide })
    );
    topPanel.position.set(0, 9, 0);
    topPanel.rotation.x = Math.PI / 2;

    const leftPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    leftPanel.position.set(-10, 3, 0);
    leftPanel.rotation.y = Math.PI / 2;

    const rightPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, side: THREE.DoubleSide })
    );
    rightPanel.position.set(10, 3, 0);
    rightPanel.rotation.y = -Math.PI / 2;

    const bottomPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide })
    );
    bottomPanel.position.set(0, -8, 0);
    bottomPanel.rotation.x = -Math.PI / 2;

    envScene.add(topPanel, leftPanel, rightPanel, bottomPanel);
    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();

    return {
      envMap: rt.texture,
      dispose: () => {
        rt.dispose();
        topPanel.geometry.dispose();
        (topPanel.material as any).dispose();
        leftPanel.geometry.dispose();
        (leftPanel.material as any).dispose();
        rightPanel.geometry.dispose();
        (rightPanel.material as any).dispose();
        bottomPanel.geometry.dispose();
        (bottomPanel.material as any).dispose();
      }
    };
  } catch {
    return { envMap: null, dispose: () => {} };
  }
}

export function createAdaptiveGovernor(renderer: any): (dtSec: number) => void {
  const tiers = [Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1), 1.35, 1.0];
  let tierIdx = 0;
  renderer.setPixelRatio(tiers[0]);
  let sampleTime = 0;
  let sampleFrames = 0;

  return (dtSec: number) => {
    if (dtSec <= 0 || dtSec > 0.25) return;
    sampleTime += dtSec;
    sampleFrames += 1;
    if (sampleTime >= 1.5) {
      const fps = sampleFrames / sampleTime;
      sampleTime = 0;
      sampleFrames = 0;
      if (fps < 50 && tierIdx + 1 < tiers.length) {
        tierIdx += 1;
        renderer.setPixelRatio(tiers[tierIdx]);
      }
    }
  };
}
