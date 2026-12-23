
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Donation {
  id: number;
  product_name: string;
  category: string;
  quantity_kg: number | string;
  expiry_date: string;
  donor_name: string;
  pickup_address: string;
  description?: string | null;
  status: string;
  created_at?: string;
}

export interface CharityMatch {
  organization_id: number;
  organization_name: string;
  city: string;
  available_capacity_kg: number;
  match_score: number;
  location_match: boolean;
  reason: string;
  human_confirmation_required: boolean;
}

export interface RiskAnalysis {
  id: number;
  risk_score: number;
  risk_level: string;
  urgency: string;
  hours_remaining: number;
  recommended_action: string;
  charity_matches: CharityMatch[];
  approval_status: ApprovalStatus;
  human_approval_required: boolean;
  analyzed_at?: string;
}

export interface ProcessDonationResponse {
  workflow_status: string;
  message: string;
  donation: Donation;
  analysis: RiskAnalysis;
  human_approval_required: boolean;
}

export interface AnalysisApprovalResponse {
  id: number;
  donation_id: number;
  approval_status: ApprovalStatus;
  human_approval_required: boolean;
  message: string;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `API error: ${response.status}`;

    try {
      const body = await response.json();
      message = body.detail || message;
    } catch {
      // Keep the fallback message.
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  async checkHealth(): Promise<boolean> {
    try {
      await request("/api/v1/health");
      return true;
    } catch {
      try {
        await request("/health");
        return true;
      } catch {
        return false;
      }
    }
  },

  getDonations(): Promise<Donation[]> {
    return request<Donation[]>("/api/v1/donations");
  },

  processDonation(data: {
    product_name: string;
    category: string;
    quantity_kg: number;
    expiry_date: string;
    donor_name: string;
    pickup_address: string;
    description?: string;
  }): Promise<ProcessDonationResponse> {
    return request<ProcessDonationResponse>(
      "/api/v1/food-rescue/process",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  },

  updateAnalysisApproval(
    analysisId: number,
    approvalStatus: "approved" | "rejected",
  ): Promise<AnalysisApprovalResponse> {
    return request<AnalysisApprovalResponse>(
      `/api/v1/food-rescue/analyses/${analysisId}/approval`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: approvalStatus }),
      },
    );
  },
};

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}
