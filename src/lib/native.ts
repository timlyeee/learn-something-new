import { registerPlugin } from "@capacitor/core";
export const NativeLearning = registerPlugin<{
  backup(options: { content: string }): Promise<void>;
}>("NativeLearning");
