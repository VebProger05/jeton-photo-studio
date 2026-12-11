'use strict';

window.JetonExport = (() => {
  // Illustrator 3 path operators in a self-contained editable PostScript file.
  function illustrator({ geometry }) {
    const pt = 72 / 25.4, margin = 5 * pt;
    const xMax = geometry.w * pt + 2 * margin, yMax = geometry.h * pt + 2 * margin;
    const mm = value => (value * pt + margin).toFixed(4);
    const lines = [
      '%!PS-Adobe-3.0 EPSF-3.0', '%%Creator: Jeton Constructor', '%%Title: Laser cut paths',
      '%%BoundingBox: 0 0 ' + Math.ceil(xMax) + ' ' + Math.ceil(yMax),
      '%%HiResBoundingBox: 0 0 ' + xMax.toFixed(5) + ' ' + yMax.toFixed(5),
      '%%DocumentNeededResources: procset Adobe_Illustrator_AI3 1.0 0',
      '%%DocumentSuppliedResources: procset Adobe_Illustrator_AI3 1.0 0',
      '%%TemplateBox: 0 0 ' + Math.ceil(xMax) + ' ' + Math.ceil(yMax),
      '%AI3_Margin:0 0 0 0', '%%EndComments', '%%BeginProlog',
      '%%BeginResource: procset Adobe_Illustrator_AI3 1.0 0',
      '/m {moveto} bind def /l {lineto} bind def /s {closepath stroke} bind def',
      '/G {setgray} bind def /w {setlinewidth} bind def /j {setlinejoin} bind def',
      '%%EndResource', '%%EndProlog', '%%Page: 1 1', '0 G 0.3 w 1 j',
    ];
    for (const { ring } of geometry.profiles) {
      ring.forEach(([x, y], i) => lines.push(mm(x) + ' ' + mm(y) + (i ? ' l' : ' m')));
      lines.push('s');
    }
    lines.push('showpage', '%%Trailer', '%%EOF', '');
    return new Blob([lines.join('\n')], { type: 'application/postscript' });
  }

  function movieMime() {
    return window.MediaRecorder && HTMLCanvasElement.prototype.captureStream &&
      ['video/mp4;codecs=avc1.42001f', 'video/mp4;codecs=avc1', 'video/mp4']
        .find(mime => MediaRecorder.isTypeSupported(mime));
  }

  function renderStage(data) {
    const T = window.THREE, size = 768;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setSize(size, size, false);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    const scene = new T.Scene();
    scene.background = new T.Color(0xe5e8ed);
    const { w, h } = data.geometry;
    const span = Math.max(32, Math.max(w, h) * .71);
    const camera = new T.OrthographicCamera(-span, span, span, -span, 0.1, 200);
    camera.position.set(0, 0, 110);
    const paths = data.plateProfiles.map(({ ring }, i) => {
      const points = ring.map(([x, y]) => new T.Vector2(x - w / 2, y - h / 2));
      return i ? new T.Path(points) : new T.Shape(points);
    });
    const [outline, ...holes] = paths;
    outline.holes = holes;
    const mesh = new T.ExtrudeGeometry(outline, { depth: 1.2, bevelEnabled: false });
    mesh.translate(0, 0, -.6);
    const front = new T.MeshStandardMaterial({ color: 0x82919f, roughness: .34, metalness: .47 });
    const edge = new T.MeshStandardMaterial({ color: 0x374151, roughness: .47, metalness: .38 });
    const plate = new T.Mesh(mesh, [front, edge]);
    scene.add(plate, new T.HemisphereLight(0xeeffff, 0x939097, 2.4));
    function light(color, strength, x, y, z) {
      const directional = new T.DirectionalLight(color, strength);
      directional.position.set(x, y, z);
      scene.add(directional);
    }
    light(0xfff1de, 2.4, -30, 45, 50);
    light(0xcfdfff, 2.2, 45, 5, -28);
    light(0xf7fbff, 1.2, 30, -30, 25);

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    function draw(progress) {
      const turn = progress * 2 * Math.PI;
      plate.rotation.set(-.13 * Math.sin(turn / 2), turn, -.045 * Math.sin(turn));
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0);
      ctx.fillStyle = '#303d4b';
      ctx.font = '600 23px Arial, sans-serif';
      ctx.fillText(data.design.movieTitle, 36, 53);
      ctx.font = '17px Arial, sans-serif';
      ctx.fillText(format(w) + ' × ' + format(h) + ' мм   /   толщина в 3D 1,2 мм', 36, size - 34);
    }
    function dispose() {
      mesh.dispose(); front.dispose(); edge.dispose(); renderer.dispose(); renderer.forceContextLoss();
    }
    return { canvas, draw, dispose };
  }

  async function movie(data, mime) {
    const stage = renderStage(data);
    let stream, frame;
    try {
      stage.draw(0);
      stream = stage.canvas.captureStream(24);
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3200000 });
      return await new Promise((resolve, reject) => {
        const chunks = [];
        let failed = false;
        const start = performance.now(), duration = 6400;
        const abort = error => {
          failed = true;
          if (recorder.state === 'recording') recorder.stop();
          reject(error);
        };
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => abort(Error('Браузер прервал запись MP4.'));
        recorder.onstop = () => {
          if (failed) return;
          if (chunks.length) resolve(new Blob(chunks, { type: 'video/mp4' }));
          else reject(Error('Браузер создал пустое видео.'));
        };
        function tick(now) {
          try {
            const progress = Math.min(1, (now - start) / duration);
            stage.draw(progress);
            if (progress === 1) recorder.stop();
            else frame = requestAnimationFrame(tick);
          } catch (error) { abort(error); }
        }
        recorder.start();
        frame = requestAnimationFrame(tick);
      });
    } finally {
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => track.stop());
      stage.dispose();
    }
  }

  return { illustrator, movie, movieMime };
})();
