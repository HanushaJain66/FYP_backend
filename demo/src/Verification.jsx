import React, { useRef, useEffect, useState } from 'react';
import * as faceapi from 'face-api.js';

const Verification = () => {
    const videoRef = useRef();
    const [status, setStatus] = useState('Initializing...');
    const [lastResult, setLastResult] = useState(null);
    let detectionInterval = null;

    useEffect(() => {
        const setup = async () => {
            let stream = null;
            try {
                setStatus('Loading models...');
                await Promise.all([
                    faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
                    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
                    faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
                ]);

                setStatus('Starting camera...');
                stream = await navigator.mediaDevices.getUserMedia({ video: {} });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setStatus('Ready to scan.');
            } catch (err) {
                console.error("Setup error:", err);
                setStatus('Error: Could not start camera.');
            }
        };

        setup();

        return () => {
            if (detectionInterval) clearInterval(detectionInterval);
            if (videoRef.current && videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const handleVideoPlay = () => {
        detectionInterval = setInterval(async () => {
            if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) {
                return clearInterval(detectionInterval);
            }

            const detection = await faceapi.detectSingleFace(
                videoRef.current,
                new faceapi.SsdMobilenetv1Options()
            ).withFaceLandmarks().withFaceDescriptor();

            if (detection) {
                try {
                    const response = await fetch('http://localhost:3001/api/verify', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ descriptor: Array.from(detection.descriptor) }),
                    });
                    const result = await response.json();
                    
                    if (result.success) {
                        setLastResult({ name: result.name, status: 'Verified' });
                        setStatus(`Welcome, ${result.name}!`);
                    } else {
                        if (lastResult?.status !== 'Not Recognized') {
                             setLastResult({ name: 'Unknown', status: 'Not Recognized' });
                             setStatus('Person not recognized.');
                        }
                    }
                } catch (error) {
                    console.error('Verification API error:', error);
                    setStatus('Error connecting to server.');
                }
            }
        }, 2000); // Scan every 2 seconds
    };

    return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h2>Verification Camera</h2>
            <p><strong>Status:</strong> {status}</p>
            <video ref={videoRef} autoPlay muted onPlay={handleVideoPlay} style={{ width: '720px', maxWidth: '100%', border: '2px solid #ddd' }} />
            {lastResult && (
                <div style={{ marginTop: '20px', fontSize: '1.2em' }}>
                    <strong>Last Result:</strong> {lastResult.name} - <span style={{color: lastResult.status === 'Verified' ? 'green' : 'red'}}>{lastResult.status}</span>
                </div>
            )}
        </div>
    );
};

export default Verification;
