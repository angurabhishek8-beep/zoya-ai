import React from "react";
import ZoyaVideoAvatar, { AssistantState } from "./ZoyaVideoAvatar";

export interface ZoyaAvatarProps {
  state: AssistantState;
  lastZoyaMessage?: string;
  isMuted?: boolean;
  audioLevel?: number;
  pitch?: number;
  currentAction?: any;
  onActionChange?: (action: any) => void;
  currentExpression?: any;
  onExpressionChange?: (expression: any) => void;
  autoWordSync?: boolean;
  modelView?: any;
  wardrobe?: any;
  onOpenOtherOptions?: () => void;
  onOpenSettings?: () => void;
  onSpeakCustomText?: (text: string, action?: any, expression?: any) => void;
}

export default function ZoyaAvatar({
  state,
  lastZoyaMessage,
  isMuted = false,
  audioLevel = 0,
}: ZoyaAvatarProps) {
  // Widescreen 16:9 cinematic video avatar
  return (
    <div className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-auto">
      <ZoyaVideoAvatar
        state={state}
        lastZoyaMessage={lastZoyaMessage}
        isMuted={isMuted}
        audioLevel={audioLevel}
      />
    </div>
  );
}
