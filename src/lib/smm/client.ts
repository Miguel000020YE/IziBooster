import type { OrderStatus } from "@/types/database";

export interface SmmProviderConfig {
  apiUrl: string;
  apiKey: string;
}

export interface SmmAddOrderResult {
  order: string;
}

export interface SmmOrderStatusResult {
  status: OrderStatus;
  rawStatus: string;
  charge: number;
  startCount: number;
  remains: number;
  currency?: string;
}

export interface SmmRefillResult {
  refill: string;
}

export interface SmmBalanceResult {
  balance: number;
  currency: string;
}

function normalizeSmmStatus(raw: string | undefined): OrderStatus {
  const value = (raw ?? "").trim().toLowerCase();
  if (value === "completed" || value === "complete") return "completed";
  if (value === "in progress" || value === "in_progress") return "in_progress";
  if (value === "processing") return "processing";
  if (value === "partial") return "partial";
  if (
    value === "canceled" ||
    value === "cancelled" ||
    value === "refunded" ||
    value === "fail" ||
    value === "failed"
  ) {
    return "canceled";
  }
  return "pending";
}

/**
 * Client serveur pour les fournisseurs compatibles avec l'API standard SMM v2.
 */
export class SmmClient {
  private readonly apiUrl: string;
  private readonly apiKey: string;

  constructor(config: SmmProviderConfig) {
    this.apiUrl = config.apiUrl;
    this.apiKey = config.apiKey;
  }

  private async postAction<T extends Record<string, unknown>>(
    params: Record<string, string | number>
  ): Promise<T> {
    const body = new URLSearchParams();
    body.set("key", this.apiKey);
    for (const [k, v] of Object.entries(params)) {
      body.set(k, String(v));
    }

    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      cache: "no-store",
    });

    const data = (await response.json()) as T & { error?: string };

    if (!response.ok || data.error) {
      throw new Error(
        data.error || `Erreur API SMM (${response.status} ${response.statusText})`
      );
    }

    return data;
  }

  async addOrder(
    serviceId: string,
    link: string,
    quantity: number
  ): Promise<SmmAddOrderResult> {
    const data = await this.postAction<{ order?: number | string }>({
      action: "add",
      service: serviceId,
      link,
      quantity,
    });

    if (data.order === undefined || data.order === null) {
      throw new Error("Le fournisseur SMM n'a pas retourné d'identifiant de commande.");
    }

    return { order: String(data.order) };
  }

  async getOrderStatus(externalOrderId: string): Promise<SmmOrderStatusResult> {
    const data = await this.postAction<{
      status?: string;
      charge?: string | number;
      start_count?: string | number;
      remains?: string | number;
      currency?: string;
    }>({
      action: "status",
      order: externalOrderId,
    });

    return {
      status: normalizeSmmStatus(data.status),
      rawStatus: data.status ?? "Pending",
      charge: Number(data.charge ?? 0),
      startCount: Number.parseInt(String(data.start_count ?? 0), 10) || 0,
      remains: Number.parseInt(String(data.remains ?? 0), 10) || 0,
      currency: data.currency,
    };
  }

  async requestRefill(externalOrderId: string): Promise<SmmRefillResult> {
    const data = await this.postAction<{ refill?: number | string }>({
      action: "refill",
      order: externalOrderId,
    });

    return {
      refill: String(data.refill ?? externalOrderId),
    };
  }

  async getBalance(): Promise<SmmBalanceResult> {
    const data = await this.postAction<{
      balance?: string | number;
      currency?: string;
    }>({
      action: "balance",
    });

    return {
      balance: Number(data.balance ?? 0),
      currency: data.currency ?? "USD",
    };
  }

  async getServices(): Promise<Array<Record<string, unknown>>> {
    const body = new URLSearchParams({
      key: this.apiKey,
      action: "services",
    });

    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Erreur récupération catalogue SMM (${response.status})`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Format de catalogue SMM inattendu.");
    }
    return data;
  }
}

export function isPlaceholderProviderKey(apiKey: string | null | undefined): boolean {
  return !apiKey || apiKey.includes("REPLACE_WITH_");
}
