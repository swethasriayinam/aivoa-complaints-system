import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const initialFormState = {
  complaintSource: '',
  customerName: '',
  productName: '',
  productStrength: '',
  batchNumber: '',
  affectedQuantity: '',
  mfgDate: '',
  expiryDate: '',
  originatingSiteBlock: 'Manufacturing',
  impactedNonProductMaterials: '',
  complaintCategory: '',
  complaintDescription: '',
  severity: '',
  suggestedNextAction: '',
  initialRiskAssessment: '',
};

const initialState = {
  form: initialFormState,
  messages: [
    {
      id: '1',
      sender: 'assistant',
      text: 'Ready to process complaints. Upload a PDF report or type message details.',
    },
  ],
  loading: false,
  status: 'Pending Triage',
};

export const sendChatMessage = createAsyncThunk(
  'complaint/sendMessage',
  async (message, { getState }) => {
    const state = getState();
    const response = await fetch('http://localhost:8000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, currentForm: state.complaint.form }),
    });
    return await response.json();
  }
);

export const uploadDocument = createAsyncThunk(
  'complaint/uploadDoc',
  async (file, { getState }) => {
    const state = getState();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('currentForm', JSON.stringify(state.complaint.form));

    const response = await fetch('http://localhost:8000/api/upload', {
      method: 'POST',
      body: formData,
    });
    return await response.json();
  }
);

export const commitComplaintToDB = createAsyncThunk(
  'complaint/commitDB',
  async (_, { getState }) => {
    const state = getState();
    const response = await fetch('http://localhost:8000/api/commit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.complaint.form),
    });
    return await response.json();
  }
);

const complaintSlice = createSlice({
  name: 'complaint',
  initialState,
  reducers: {
    addUserMessage: (state, action) => {
      state.messages.push({
        id: Date.now().toString(),
        sender: 'user',
        text: action.payload,
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (state) => { state.loading = true; })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.form = action.payload.form;
        state.status = 'Ready to Commit';
        state.messages.push({ id: Date.now().toString(), sender: 'assistant', text: action.payload.response });
      })
      .addCase(uploadDocument.pending, (state) => { state.loading = true; })
      .addCase(uploadDocument.fulfilled, (state, action) => {
        state.loading = false;
        state.form = action.payload.form;
        state.status = 'Ready to Commit';
        state.messages.push({ id: Date.now().toString(), sender: 'assistant', text: action.payload.response });
      })
      .addCase(commitComplaintToDB.fulfilled, (state, action) => {
        state.status = 'Committed';
        state.messages.push({ id: Date.now().toString(), sender: 'assistant', text: `Successfully saved complaint record (ID #${action.payload.id}) to database.` });
      });
  },
});

export const { addUserMessage } = complaintSlice.actions;
export default complaintSlice.reducer;