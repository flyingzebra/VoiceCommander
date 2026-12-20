function VoiceChart(elements, oVoiceFeatures, demo)
{
    const canvas = elements.chart;
    const context = canvas.getContext("2d");
    const strip = document.createElement("canvas");
    const columns = strip.width = Math.round(demo.length / oVoiceFeatures.hopSize);
    const bins = strip.height = oVoiceFeatures.binCount;
    const layer = strip.getContext("2d");
    const image = layer.createImageData(columns, bins);
    const waveform = new Float32Array(demo.length);
    const previewFrames = [];
    let frames = [];
    let samples = demo;
    let isLive = false;
    let mode = "wave";
    let cursor = -1;
    let isPending = false;

    for (let i = 0; i + oVoiceFeatures.fftSize <= demo.length; i += oVoiceFeatures.hopSize)
    {
        previewFrames.push(oVoiceFeatures.spectrum(demo.subarray(i, i + oVoiceFeatures.fftSize)));
    }

    function drawWaveform(width, height)
    {
        const gradient = context.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, "#ad86ff");
        gradient.addColorStop(0.52, "#928fff");
        gradient.addColorStop(1, "#58e6d9");
        context.fillStyle = gradient;
        const bars = Math.floor(width / 4);
        const step = samples.length / bars;
        for (let j = 0; j < bars; j++)
        {
            let peak = 0;
            const end = Math.min((j + 1) * step, samples.length);
            for (let i = Math.floor(step * j); i < end; i++)
            {
                peak = Math.max(peak, Math.abs(samples[i]));
            }

            const scale = Math.pow(peak, 0.57) * (isLive ? 1.9 : 1.15);
            const size = Math.min(height - 2, 2.5 + (height - 4) * scale);
            const x = (j + 0.5) * width / bars;
            context.beginPath();
            context.roundRect(x - 1.25, (height - size) / 2, 2.5, size, 1.25);
            context.fill();
        }
    }

    function drawSpectrum(width, height)
    {
        image.data.fill(0);
        for (let j = 0; j < frames.length; j++)
        {
            for (let k = 0; k < bins; k++)
            {
                const index = ((bins - 1 - k) * columns + columns - frames.length + j) * 4;
                const intensity = Math.max(0, Math.min(1, (frames[j][k] + 100) / 75));
                image.data[index] = 100 + 60 * intensity;
                image.data[index + 1] = 70 + 185 * intensity * intensity;
                image.data[index + 2] = 255;
                image.data[index + 3] = 255 * Math.min(1, intensity * 1.6);
            }
        }
        layer.putImageData(image, 0, 0);
        context.drawImage(strip, 0, 0, width, height);
    }

    function paint()
    {
        isPending = false;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height)
        {
            return;
        }

        const scale = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale))
        {
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
        }
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.clearRect(0, 0, width, height);
        context.fillStyle = "rgba(200,201,255,.085)";
        for (let i = 0; i <= 12; i++)
        {
            context.fillRect(Math.round(i * (width - 1) / 12), 0, 1, height);
        }
        for (let i = 1; i <= 3; i++)
        {
            context.fillRect(0, i * height / 4, width, 1);
        }
        if (mode === "wave")
        {
            drawWaveform(width, height);
        }
        else
        {
            drawSpectrum(width, height);
        }
        if (cursor >= 0)
        {
            const x = Math.min(width, cursor * width);
            context.fillStyle = "#11132b88";
            context.fillRect(x, 0, width - x, height);
            context.fillStyle = "white";
            context.fillRect(x, 0, 2, height);
        }
    }

    function draw()
    {
        if (!isPending)
        {
            isPending = true;
            requestAnimationFrame(paint);
        }
    }

    function setAxis(marks)
    {
        elements.axis.innerHTML = marks.map(mark => "<span>" + mark + "</span>").join("");
    }

    this.preview = function()
    {
        cursor = -1;
        isLive = false;
        samples = demo;
        frames = previewFrames;
        setAxis(["0 s","1 s","2 s","3 s"]);
        draw();
    };

    this.startLive = function()
    {
        cursor = -1;
        isLive = true;
        samples = waveform;
        waveform.fill(0);
        frames = [];
        setAxis(["−3 s","−2 s","−1 s","Now"]);
        draw();
    };

    this.append = function(packet, spectrum)
    {
        waveform.copyWithin(0, packet.length);
        waveform.set(packet, waveform.length - packet.length);
        frames.push(spectrum);
        if (frames.length > columns)
        {
            frames.shift();
        }
        draw();
    };

    this.setCursor = function(position)
    {
        cursor = position;
        draw();
    };

    for (const key of ["wave","spec"])
    {
        elements[key].onclick = function()
        {
            mode = key;
            elements.wave.setAttribute("aria-pressed", String(mode === "wave"));
            elements.spec.setAttribute("aria-pressed", String(mode === "spec"));
            canvas.setAttribute("aria-label", elements[key].textContent);
            draw();
        };
    }
    window.addEventListener("resize", draw);
}
