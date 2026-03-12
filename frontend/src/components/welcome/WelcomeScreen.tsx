"use client";

import React from "react";
import { Dashboard } from "@/components/dashboard/Dashboard";

interface WelcomeScreenProps {
  onUploadClick?: () => void;
  onExportClick?: () => void;
  onProjectClick?: (projectName: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onUploadClick,
  onExportClick,
  onProjectClick,
}) => {
  return (
    <Dashboard onUploadClick={onUploadClick} onProjectClick={onProjectClick} />
  );
};
