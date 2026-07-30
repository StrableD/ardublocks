import type { ExtensionOrigin } from "@/features";

export type Extension = {
    id: string;
    name: string;
    description?: string;
    author: string;
    version: string;
    repository?: string;
    type: ExtensionOrigin;
}