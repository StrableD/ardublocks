import { ApiResponse } from "@/contracts/types/electron";
import { ApiMap, ReducedRoute } from "../types";
import { Transport } from "./transport";

export abstract class Client<API extends ApiMap> {
    constructor(protected transport: Transport) {}

    protected abstract featurePrefix: string;

    protected call<Name extends ReducedRoute['name']>(route: ReducedRoute, req?: API[Name]['req']): Promise<ApiResponse<API[Name]['res']>> {
        return this.transport.request<typeof req, API[Name]['res']>(this.featurePrefix, route, req);
    }
}