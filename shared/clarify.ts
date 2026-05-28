export interface ClarifyRequest {
  text: string;
  tone: string;
}

export interface ClarifySuccessResponse {
  text: string;
  requestId?: string;
}

export interface ClarifyErrorDetails {
  message: string;
  code: string;
  requestId?: string;
}

export interface ClarifyErrorResponse {
  error: ClarifyErrorDetails;
}
