import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

function getCookie(name: string) {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift();
  return null;
}

// Request interceptor to add JWT token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      const googtrans = getCookie('googtrans');
      if (googtrans) {
        const langCode = googtrans.split('/').pop();
        if (langCode) {
          config.headers['Accept-Language'] = langCode;
        }
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Redirect to login if not already there
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// API methods
export const authAPI = {
  login: (email: string, password: string) => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return api.post('/auth/login', { email, password, timezone });
  },
  register: (data: any) => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return api.post('/auth/register', { ...data, timezone });
  },
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) =>
    api.post('/auth/reset-password', { token, newPassword }),
};

export const therapistAPI = {
  getAll: (params?: any) => api.get('/therapists', { params }),
  getById: (id: string) => api.get(`/therapists/${id}`),
  getMyProfile: () => api.get('/therapists/me'),
  getMyPayments: (params?: any) => api.get('/therapists/me/payments', { params }),
  createOrUpdate: (data: any) => api.post('/therapists', data),
  updateAvailability: (id: string, availability: any) =>
    api.put(`/therapists/${id}/availability`, { availability }),
  getStats: (id: string) => api.get(`/therapists/${id}/stats`),
  getCompensationConfig: () => api.get('/therapists/compensation-config'),
  signIca: (formData: FormData) =>
    api.post('/therapists/sign-ica', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  uploadDocuments: (formData: FormData) =>
    api.post('/therapists/upload-documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
};

export const clientAPI = {
  getAll: () => api.get('/clients'),
  getById: (id: string) => api.get(`/clients/${id}`),
  getMyProfile: () => api.get('/clients/me'),
  createOrUpdate: (data: any) => api.post('/clients', data),
  submitIntake: (data: any) => api.post('/clients/intake', data),
  getIntakeStatus: () => api.get('/clients/intake/status'),
  uploadDocument: (id: string, data: any) =>
    api.post(`/clients/${id}/documents`, data),
  uploadDocumentFile: (id: string, formData: FormData) =>
    api.post(`/clients/${id}/documents`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  getDocuments: (id: string) => api.get(`/clients/${id}/documents`),
  searchDocuments: (id: string, params?: any) =>
    api.get(`/clients/${id}/documents/search`, { params }),
  deleteDocument: (id: string, docId: string) =>
    api.delete(`/clients/${id}/documents/${docId}`),
  getTherapyTimeline: (id: string) => api.get(`/clients/${id}/timeline`),
  // Accessibility mode (Feature 1)
  getAccessibility: () => api.get('/clients/me/accessibility'),
  updateAccessibility: (data: any, clientId?: string) =>
    api.put('/clients/me/accessibility', data, { params: clientId ? { clientId } : undefined }),
};

export const sessionAPI = {
  getAll: (params?: any) => api.get('/sessions', { params }),
  getUpcoming: () => api.get('/sessions/upcoming'),
  getById: (id: string) => api.get(`/sessions/${id}`),
  create: (data: any) => api.post('/sessions', data),
  outstanding: () => api.get('/sessions/outstanding'),
  finalizeSoap: (id: string) => api.post(`/sessions/${id}/soap-note/finalize`),
  addSoapAddendum: (id: string, body: string) =>
    api.post(`/sessions/${id}/soap-note/addendum`, { body }),
  update: (id: string, data: any) => api.put(`/sessions/${id}`, data),
  cancel: (id: string, data: { reason?: string; loggedByTherapist?: boolean }) =>
    api.delete(`/sessions/${id}`, { data }),
  start: (id: string) => api.post(`/sessions/${id}/start`),
  complete: (id: string, notes?: string) =>
    api.post(`/sessions/${id}/complete`, { notes }),
  saveSoapNote: (id: string, soapNote: any) =>
    api.post(`/sessions/${id}/soap-note`, soapNote),
  recordAttendance: (id: string, data: { status: 'attended' | 'no-show' | 'cancelled-by-client' | 'cancelled-by-therapist' | 'late-cancel'; notes?: string }) =>
    api.post(`/sessions/${id}/attendance`, data),
  generateSoap: (id: string, notes?: string) =>
    api.post(`/sessions/${id}/generate-soap`, { notes }),
  saveTranscript: (id: string, data: { text: string; originalLanguage: string; translatedText?: any }) =>
    api.post(`/sessions/${id}/transcript`, data),
  getTranscriptTranslation: (id: string, language: string) =>
    api.get(`/sessions/${id}/transcript/${language}`),
};

export const evaluationAPI = {
  getMyEvaluation: () => api.get('/evaluations/my-evaluation'),
  book: () => api.post('/evaluations/book'),
  paymentComplete: (data: { evaluationId: string; stripeCheckoutSessionId: string; stripePaymentIntentId?: string }) =>
    api.post('/evaluations/payment-complete', data),
  getAvailableTherapists: () => api.get('/evaluations/available-therapists'),
  selectTherapist: (data: { evaluationId: string; therapistId: string; scheduledDate: string; scheduledTime: string }) =>
    api.post('/evaluations/select-therapist', data),
  startReview: (id: string) => api.post(`/evaluations/${id}/start-review`),
  therapistReady: (id: string, data?: { therapistNotes?: string }) =>
    api.post(`/evaluations/${id}/therapist-ready`, data),
  startMeeting: (id: string) => api.post(`/evaluations/${id}/start-meeting`),
  complete: (id: string, data: { subscriptionTier?: string; notes?: string; resourceIds?: string[]; grantResourceAccess?: boolean }) =>
    api.post(`/evaluations/${id}/complete`, data),
  cancel: (id: string, reason?: string) =>
    api.post(`/evaluations/${id}/cancel`, { reason }),
  get: (id: string) => api.get(`/evaluations/${id}`),
  getDetails: (id: string) => api.get(`/evaluations/${id}/details`),
  getAll: (params?: any) => api.get('/evaluations', { params }),
  getTherapistAssignments: () => api.get('/evaluations/my-assignments'),
  adminAssignTherapist: (id: string, therapistId: string) =>
    api.put(`/evaluations/${id}/assign-therapist`, { therapistId }),
};

export const subscriptionAPI = {
  getPricing: () => api.get('/subscriptions/pricing'),
  subscribe: (tier: string) => api.post('/subscriptions/subscribe', { tier }),
  getCurrent: () => api.get('/subscriptions/current'),
  getRemainingSessions: () => api.get('/subscriptions/remaining-sessions'),
  cancel: (reason?: string) =>
    api.delete('/subscriptions/cancel', { data: { reason } }),
  getHistory: () => api.get('/subscriptions/history'),
  getEvaluationCredit: () => api.get('/subscriptions/evaluation-credit'),
};

export const stripeAPI = {
  getConfig: () => api.get('/stripe/config'),
  createCheckoutSession: (tier: string) => api.post('/stripe/create-checkout-session', { tier }),
  createEvaluationCheckout: (evaluationId: string) => api.post('/stripe/create-evaluation-checkout', { evaluationId }),
  verifyEvaluationPayment: (sessionId: string, evaluationId: string) =>
    api.post('/stripe/verify-evaluation-payment', { sessionId, evaluationId }),
  createUpgradeCheckout: (newTier: string) => api.post('/stripe/create-upgrade-checkout', { newTier }),
  createPaymentIntent: (sessionId: string) => api.post('/stripe/create-payment-intent', { sessionId }),
  createCancellationPayment: (sessionId: string) => api.post('/stripe/create-cancellation-payment', { sessionId }),
  confirmPayment: (paymentIntentId: string) => api.post('/stripe/confirm-payment', { paymentIntentId }),
  processSessionPayment: (sessionId: string) => api.post('/stripe/process-session-payment', { sessionId }),
  verifyCheckoutSession: (sessionId: string) => api.post('/stripe/verify-checkout', { sessionId }),
  createSessionPaymentCheckout: (data: any) => api.post('/stripe/create-session-payment', data),
  verifySessionPayment: (sessionId: string) => api.post('/stripe/verify-session-payment', { sessionId }),
  refundPayment: (paymentId: string, amount?: number, reason?: string) =>
    api.post('/stripe/refund', { paymentId, amount, reason }),
};

export const assignmentAPI = {
  getAll: (params?: any) => api.get('/assignments', { params }),
  getById: (id: string) => api.get(`/assignments/${id}`),
  create: (data: any) => api.post('/assignments', data),
  update: (id: string, data: any) => api.put(`/assignments/${id}`, data),
  markComplete: (id: string) => api.put(`/assignments/${id}`, { completed: true }),
  addFeedback: (id: string, data: { feedback: string; rating?: number }) =>
    api.post(`/assignments/${id}/feedback`, data),
  delete: (id: string) => api.delete(`/assignments/${id}`),
};

export const forumAPI = {
  getPosts: (params?: any) => api.get('/forum/posts', { params }),
  getPost: (id: string) => api.get(`/forum/posts/${id}`),
  createPost: (data: any) => api.post('/forum/posts', data),
  updatePost: (id: string, data: any) => api.put(`/forum/posts/${id}`, data),
  deletePost: (id: string) => api.delete(`/forum/posts/${id}`),
  likePost: (id: string) => api.post(`/forum/posts/${id}/like`),
  pinPost: (id: string) => api.post(`/forum/posts/${id}/pin`),
  createReply: (postId: string, data: any) => api.post(`/forum/posts/${postId}/replies`, data),
  updateReply: (id: string, data: any) => api.put(`/forum/replies/${id}`, data),
  deleteReply: (id: string) => api.delete(`/forum/replies/${id}`),
  likeReply: (id: string) => api.post(`/forum/replies/${id}/like`),
};

export const messageAPI = {
  getSupportAgent: () => api.get('/messages/support-agent'),
  getConversations: () => api.get('/messages/conversations'),
  getMessages: (userId: string) => api.get(`/messages/${userId}`),
  sendMessage: (receiverId: string, content: string, type?: string, attachments?: any[]) =>
    api.post('/messages', { receiverId, content, type, attachments }),
  sendMessageWithFiles: (formData: FormData) =>
    api.post('/messages', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  markAsRead: (messageIds?: string[], senderId?: string) =>
    api.put('/messages/read', { messageIds, senderId }),
  deleteMessage: (id: string) => api.delete(`/messages/${id}`),
};

export const resourceAPI = {
  getAll: (params?: any) => api.get('/resources', { params }),
  aiSearch: (query: string, params?: any) =>
    api.get('/resources/ai-search', { params: { query, ...params } }),
  getById: (id: string) => api.get(`/resources/${id}`),
  create: (formData: FormData) => api.post('/resources', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id: string, formData: FormData) => api.put(`/resources/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id: string) => api.delete(`/resources/${id}`),
};

export const translationAPI = {
  getLanguages: () => api.get('/translation/languages'),
  translateText: (text: string, sourceLanguage: string, targetLanguage: string) =>
    api.post('/translation/translate', { text, sourceLanguage, targetLanguage }),
  detectLanguage: (text: string) => api.post('/translation/detect', { text }),
  getPreferences: () => api.get('/translation/preferences'),
  updatePreferences: (data: any) => api.put('/translation/preferences', data),
  getBilingualTherapists: (language: string) =>
    api.get('/translation/bilingual-therapists', { params: { language } }),
  realtime: (text: string, sourceLanguage: string, targetLanguage: string) =>
    api.post('/translation/realtime', { text, sourceLanguage, targetLanguage }),
  interpret: (text: string, sourceLanguage: string, targetLanguage: string, context?: string) =>
    api.post('/translation/interpret', { text, sourceLanguage, targetLanguage, context }),
  translateTranscript: (transcript: string, originalLanguage: string, targetLanguage: string) =>
    api.post('/translation/transcript', { transcript, originalLanguage, targetLanguage }),
};

export const calendarAPI = {
  // Internal calendar (built-in)
  getEvents: (params?: { startDate?: string; endDate?: string; limit?: number }) =>
    api.get('/calendar/events', { params }),
  getEvent: (eventId: string) => api.get(`/calendar/events/${eventId}`),

  // Calendar integration status
  getStatus: () => api.get('/calendar/status'),

  // External calendar sync (optional)
  connectGoogle: (data: { accessToken: string; refreshToken?: string; calendarId?: string }) =>
    api.post('/calendar/connect/google', data),
  connectOutlook: (data: { accessToken: string; refreshToken?: string; calendarId?: string }) =>
    api.post('/calendar/connect/outlook', data),
  disconnect: () => api.post('/calendar/disconnect'),

  // Calendar event URLs for manual add
  getEventUrl: (sessionId: string, provider?: string) =>
    api.get(`/calendar/event-url/${sessionId}`, { params: { provider } }),
  syncSession: (sessionId: string) => api.post(`/calendar/sync-session/${sessionId}`),
};

export const pushAPI = {
  getVapidPublicKey: () => api.get('/push/vapid-public-key'),
  subscribe: (subscription: any) => api.post('/push/subscribe', subscription),
  unsubscribe: () => api.post('/push/unsubscribe'),
};

export const familyCoachingAPI = {
  getSessions: (params?: any) => api.get('/family-coaching', { params }),
  getSession: (id: string) => api.get(`/family-coaching/${id}`),
  createSession: (data: any) => api.post('/family-coaching', data),
  updateSession: (id: string, data: any) => api.put(`/family-coaching/${id}`, data),
  cancelSession: (id: string, cancellationReason?: string) =>
    api.delete(`/family-coaching/${id}`, { data: { cancellationReason } }),
};

export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
};

// Speech assessment (Feature 2) + AI phonetic analysis (Feature 3)
export const speechAPI = {
  aiStatus: () => api.get('/speech/ai-status'),
  listTargets: (params?: { language?: string; category?: string }) =>
    api.get('/speech/targets', { params }),
  createTarget: (formData: FormData) =>
    api.post('/speech/targets', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  listSamples: (clientId?: string) =>
    api.get('/speech/samples', { params: clientId ? { clientId } : undefined }),
  createSample: (formData: FormData) =>
    api.post('/speech/samples', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getSample: (id: string) => api.get(`/speech/samples/${id}`),
  scoreSample: (id: string, data: any) => api.post(`/speech/samples/${id}/score`, data),
  requestAiDraft: (id: string) => api.post(`/speech/samples/${id}/ai-draft`),
  attachTargets: (id: string, targetIds: string[]) =>
    api.post(`/speech/samples/${id}/targets`, { targetIds }),
  addCollaborator: (id: string, data: { userId: string; role?: string }) =>
    api.post(`/speech/samples/${id}/collaborators`, data),
  deleteSample: (id: string) => api.delete(`/speech/samples/${id}`),
};

export const healthCheck = () => api.get('/health');

export const publicAPI = {
  getPlatformStats: () => api.get('/public/platform-stats'),
  submitContactForm: (data: any) => api.post('/public/contact', data),
};

export default api;

