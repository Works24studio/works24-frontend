"use client";

import { useEffect, useState } from "react";
import { clampProgress, getProgressTone } from "@/lib/utils/profile-progress";

interface ProfileProgressRingProps {
  percentage: number;
  photoUrl?: string | null;
  initials: string;
  altText: string;
  size?: number;
  strokeWidth?: number;
  imageClassName?: string;
  initialsClassName?: string;
}

export function ProfileProgressRing({
  percentage,
  photoUrl,
  initials,
  altText,
  size = 34,
  strokeWidth = 3,
  imageClassName,
  initialsClassName,
}: ProfileProgressRingProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const clamped = clampProgress(percentage);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tone = getProgressTone(clamped);

  const innerSize = Math.max(20, size - strokeWidth * 2 - 4);

  return (
    <span
      style={{ width: size, height: size }}
      className="relative inline-flex shrink-0 items-center justify-center"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        {clamped > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tone.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        )}
      </svg>

      {photoUrl && !imgFailed ? (
        <img
          src={photoUrl}
          alt={altText}
          onError={() => setImgFailed(true)}
          style={{ width: innerSize, height: innerSize }}
          className={
            imageClassName ??
            "rounded-full border border-slate-100 bg-white object-cover"
          }
        />
      ) : (
        <span
          style={{ width: innerSize, height: innerSize }}
          className={
            initialsClassName ??
            "flex items-center justify-center rounded-full bg-[#041E42] text-[10px] font-bold text-[#C69749]"
          }
        >
          {initials}
        </span>
      )}
    </span>
  );
}