import React, { useRef, useEffect, useState } from 'react';
import * as faceapi from 'face-api.js';

const Registration = () => {
    const videoRef = useRef();
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [studentName, setStudentName] = useState('');
    const [status, setStatus] = useState('Loading face recognition models...');

    useEffect(() => {
        let stream = null; // Keep track of the stream for cleanup

        const setup = async () => {
            try {
                // Load models
                const MODEL_URL = '/models'; 
                await Promise.all([
                    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
                ]);
                setModelsLoaded(true);
                setStatus('Models loaded. Starting camera...');

                // Start video stream
                stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setStatus('Ready to capture.');

            } catch (err) {
                console.error("Camera/Model setup error:", err);
                if (err.name === 'NotAllowedError') {
                    setStatus('Camera access denied. Please check permissions.');
                } else {
                    setStatus('Error starting camera. See console for details.');
                }
            }
        };

        setup();

        // Cleanup function to run when the component unmounts
        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []); // The empty dependency array ensures this runs only once.

    const handleRegister = async () => {
        if (!studentName) {
            setStatus('Please enter a name.');
            return;
        }
        if (!videoRef.current) {
            setStatus('Video feed not available.');
            return;
        }

        setStatus('Detecting face...');
        const video = videoRef.current;
        const detections = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();

        if (detections) {
            setStatus('Face detected! Sending to server...');
            const faceDescriptor = detections.descriptor;

            try {
                // Assuming your Express server is running on port 3001
                const response = await fetch('http://localhost:3001/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        studentName: studentName,
                        descriptor: Array.from(faceDescriptor) // Convert Float32Array
                    }),
                });

                const data = await response.json();

                if (response.ok) {
                    setStatus(`Success! Registered ${studentName}.`);
                } else {
                    throw new Error(data.message || 'Registration failed on server.');
                }
            } catch (error) {
                console.error('Registration API error:', error);
                setStatus(`Error: ${error.message}`);
            }
        } else {
            setStatus('No face detected. Please position your face clearly and try again.');
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
                <h1 className="text-2xl font-bold text-center text-gray-800 mb-2">Register Student</h1>
                <p className="text-center text-gray-500 mb-6">Position your face in the center of the camera feed.</p>
                
                <div className="relative w-full aspect-video mb-4 rounded-lg overflow-hidden border">
                    <video ref={videoRef} autoPlay muted className="w-full h-full object-cover" />
                </div>
                
                <p className="text-center font-medium h-6 mb-4">{status}</p>

                <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter Student Name"
                    className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 transition-shadow mb-4"
                />
                
                <button
                    onClick={handleRegister}
                    disabled={!modelsLoaded || status.includes('Sending')}
                    className="w-full px-4 py-3 text-white font-semibold bg-blue-600 rounded-lg shadow-md hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
                >
                    Register Face
                </button>
            </div>
        </div>
    );
};

export default Registration;

