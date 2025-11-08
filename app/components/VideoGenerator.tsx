'use client';

import { useState, useRef, useEffect } from 'react';

export default function VideoGenerator() {
  const [text, setText] = useState('');
  const [fontSize, setFontSize] = useState(48);
  const [textColor, setTextColor] = useState('#ffffff');
  const [bgColor, setBgColor] = useState('#000000');
  const [duration, setDuration] = useState(3);
  const [animation, setAnimation] = useState('fade');
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const generateVideo = async () => {
    if (!text.trim()) {
      alert('Please enter some text');
      return;
    }

    setIsGenerating(true);
    setVideoUrl(null);

    try {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Set canvas size
      canvas.width = 1920;
      canvas.height = 1080;

      const fps = 30;
      const totalFrames = duration * fps;
      const frames: string[] = [];

      // Generate frames
      for (let i = 0; i < totalFrames; i++) {
        const progress = i / totalFrames;

        // Clear canvas
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Set text properties
        ctx.fillStyle = textColor;
        ctx.font = `bold ${fontSize}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Apply animation
        let opacity = 1;
        let scale = 1;
        let y = canvas.height / 2;

        switch (animation) {
          case 'fade':
            if (progress < 0.2) {
              opacity = progress / 0.2;
            } else if (progress > 0.8) {
              opacity = (1 - progress) / 0.2;
            }
            break;
          case 'slide':
            y = canvas.height / 2 + (1 - progress) * canvas.height;
            if (progress > 0.9) {
              opacity = (1 - progress) / 0.1;
            }
            break;
          case 'zoom':
            if (progress < 0.3) {
              scale = progress / 0.3;
            } else if (progress > 0.7) {
              scale = (1 - progress) / 0.3;
            }
            break;
          case 'typewriter':
            const charsToShow = Math.floor(text.length * Math.min(progress * 1.5, 1));
            const displayText = text.substring(0, charsToShow);
            ctx.globalAlpha = 1;
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.fillText(displayText, 0, 0);
            ctx.restore();
            frames.push(canvas.toDataURL('image/png'));
            continue;
        }

        ctx.globalAlpha = opacity;
        ctx.save();
        ctx.translate(canvas.width / 2, y);
        ctx.scale(scale, scale);

        // Word wrap
        const words = text.split(' ');
        const lines: string[] = [];
        let currentLine = words[0];

        for (let j = 1; j < words.length; j++) {
          const testLine = currentLine + ' ' + words[j];
          const metrics = ctx.measureText(testLine);
          if (metrics.width > canvas.width - 100) {
            lines.push(currentLine);
            currentLine = words[j];
          } else {
            currentLine = testLine;
          }
        }
        lines.push(currentLine);

        const lineHeight = fontSize * 1.2;
        const startY = -(lines.length - 1) * lineHeight / 2;

        lines.forEach((line, index) => {
          ctx.fillText(line, 0, startY + index * lineHeight);
        });

        ctx.restore();

        // Capture frame
        frames.push(canvas.toDataURL('image/png'));
      }

      // Create video using MediaRecorder
      const stream = canvas.captureStream(fps);
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 5000000,
      });

      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setIsGenerating(false);
      };

      mediaRecorder.start();

      // Render frames to canvas
      for (let i = 0; i < frames.length; i++) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, 0, 0);
            setTimeout(resolve, 1000 / fps);
          };
          img.src = frames[i];
        });
      }

      mediaRecorder.stop();

    } catch (error) {
      console.error('Error generating video:', error);
      alert('Error generating video. Please try again.');
      setIsGenerating(false);
    }
  };

  const downloadVideo = () => {
    if (!videoUrl) return;

    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = 'text-video.webm';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Controls */}
        <div className="space-y-6">
          <div>
            <label className="block text-white font-semibold mb-2">
              Your Text
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full h-32 px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Enter your text here..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-white font-semibold mb-2">
                Font Size: {fontSize}px
              </label>
              <input
                type="range"
                min="20"
                max="120"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">
                Duration: {duration}s
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-white font-semibold mb-2">
                Text Color
              </label>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-full h-12 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">
                Background Color
              </label>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-full h-12 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-white font-semibold mb-2">
              Animation Style
            </label>
            <select
              value={animation}
              onChange={(e) => setAnimation(e.target.value)}
              className="w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="fade" className="bg-gray-800">Fade In/Out</option>
              <option value="slide" className="bg-gray-800">Slide Up</option>
              <option value="zoom" className="bg-gray-800">Zoom In/Out</option>
              <option value="typewriter" className="bg-gray-800">Typewriter</option>
            </select>
          </div>

          <button
            onClick={generateVideo}
            disabled={isGenerating}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold py-4 px-6 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100"
          >
            {isGenerating ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating Video...
              </span>
            ) : (
              'Generate Video'
            )}
          </button>
        </div>

        {/* Preview/Output */}
        <div className="space-y-4">
          <div className="bg-black rounded-lg overflow-hidden aspect-video flex items-center justify-center">
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                className="w-full h-full"
                autoPlay
                loop
              />
            ) : (
              <div className="text-center text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <p>Your video will appear here</p>
              </div>
            )}
          </div>

          {videoUrl && (
            <button
              onClick={downloadVideo}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-200"
            >
              Download Video
            </button>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>
    </div>
  );
}
