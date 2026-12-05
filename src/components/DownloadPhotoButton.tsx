import React, { useState } from "react";
import { DownloadOutlined, LoadingOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";
import { downloadImage } from "../utils/download";

export interface DownloadPhotoButtonProps {
  url?: string | null;
  filename?: string | null;
  label?: string;
  variant?: "overlay" | "inline";
  className?: string;
}

export const DownloadPhotoButton: React.FC<DownloadPhotoButtonProps> = ({
  url,
  filename,
  label = "Unduh",
  variant = "overlay",
  className = "",
}) => {
  const [downloading, setDownloading] = useState(false);

  if (!url) return null;

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (downloading) return;

    try {
      setDownloading(true);
      await downloadImage(url, filename || undefined);
    } finally {
      setDownloading(false);
    }
  };

  if (variant === "inline") {
    return (
      <Tooltip title={`Unduh ${filename || "foto"}`}>
        <button
          type="button"
          onClick={handleClick}
          disabled={downloading}
          className={`inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#00bcd4] bg-slate-100/90 hover:bg-cyan-50 border border-slate-200/80 hover:border-cyan-200 px-2.5 py-1 rounded-lg cursor-pointer transition-colors disabled:opacity-60 ${className}`}
        >
          {downloading ? (
            <LoadingOutlined className="text-xs" />
          ) : (
            <DownloadOutlined className="text-xs" />
          )}
          <span>{label}</span>
        </button>
      </Tooltip>
    );
  }

  return (
    <Tooltip title={`Unduh ${filename || "foto"}`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={downloading}
        className={`absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 bg-gray-900/75 hover:bg-gray-900/95 backdrop-blur-xs text-white text-[11px] sm:text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-white/20 shadow-sm cursor-pointer transition-all disabled:opacity-60 ${className}`}
      >
        {downloading ? (
          <LoadingOutlined className="text-xs" />
        ) : (
          <DownloadOutlined className="text-xs" />
        )}
        <span>{label}</span>
      </button>
    </Tooltip>
  );
};

export default DownloadPhotoButton;
