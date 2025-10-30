/* tslint:disable */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Copyright 2025 Google LLC

// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at

//     https://www.apache.org/licenses/LICENSE-2.0

// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import {useAtom} from 'jotai';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  BumpSessionAtom,
  ImageSentAtom,
  ImageSrcAtom,
  IsCameraOpenAtom,
  IsUploadedImageAtom,
} from './atoms';
import {useResetState} from './hooks';

export function CameraView() {
  const [isCameraOpen, setIsCameraOpen] = useAtom(IsCameraOpenAtom);
  const [, setImageSrc] = useAtom(ImageSrcAtom);
  const [, setIsUploadedImage] = useAtom(IsUploadedImageAtom);
  const [, setImageSent] = useAtom(ImageSentAtom);
  const [, setBumpSession] = useAtom(BumpSessionAtom);
  const resetState = useResetState();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({video: true});
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError(
        'Could not access the camera. Please ensure you have granted permission.',
      );
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isCameraOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isCameraOpen, startCamera, stopCamera]);

  const handleCapture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(-1, 1); // Flip horizontally to match mirrored preview
        ctx.drawImage(
          videoRef.current,
          -canvas.width,
          0,
          canvas.width,
          canvas.height,
        );
        const dataUrl = canvas.toDataURL('image/png');
        resetState();
        setImageSrc(dataUrl);
        setIsUploadedImage(true);
        setImageSent(false);
        setBumpSession((prev) => prev + 1);
        setIsCameraOpen(false);
      }
    }
  };

  const handleClose = () => {
    setIsCameraOpen(false);
  };

  if (!isCameraOpen) {
    return null;
  }

  return (
    <div
      className="absolute inset-0 bg-black bg-opacity-75 flex flex-col items-center justify-center z-50"
      aria-modal="true"
      role="dialog">
      <div className="bg-[var(--bg-color)] p-4 rounded-lg shadow-lg relative max-w-[90vw] max-h-[90vh] flex flex-col">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-auto max-h-[calc(90vh-120px)] rounded"
          style={{transform: 'scaleX(-1)'}} // Mirror view for selfie-style
        />
        {error && <div className="text-red-500 mt-2 text-center">{error}</div>}
        <div className="flex justify-center gap-4 mt-4 shrink-0">
          <button
            onClick={handleCapture}
            disabled={!!error}
            aria-label="Capture image"
            className="button bg-[#3B68FF] !text-white !border-none px-6 py-2 flex items-center gap-2">
            <div className="text-lg">📸</div>
            Capture
          </button>
          <button
            onClick={handleClose}
            aria-label="Close camera view"
            className="button secondary px-6 py-2 flex items-center gap-2">
            <div className="text-lg">❌</div>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
