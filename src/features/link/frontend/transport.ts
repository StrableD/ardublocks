import { ApiResponse } from "@/contracts/types/electron";
import { ReducedRoute } from "../types";

export interface Transport {
    request<Req, Res>(feature: string, route: ReducedRoute, payload?: Req): Promise<ApiResponse<Res>>;
}