import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { sendChatMessage, uploadDocument, commitComplaintToDB, addUserMessage } from './store/complaintSlice';
import { Send, Paperclip, Bot, CheckCircle } from 'lucide-react';

export default function App() {
  const dispatch = useDispatch();
  const { form, messages, loading, status } = useSelector((state) => state.complaint);
  const [inputMessage, setInputMessage] = useState('');

  const handleSend = () => {
    if (!inputMessage.trim()) return;
    dispatch(addUserMessage(inputMessage));
    dispatch(sendChatMessage(inputMessage));
    setInputMessage('');
  };

  const handleFileUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      dispatch(addUserMessage(`[Uploaded Document]: ${file.name}`));
      dispatch(uploadDocument(file));
    }
  };

  const handleCommit = () => {
    dispatch(commitComplaintToDB());
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-800 font-sans">
      {/* LEFT PANEL: QMS Form (Read-Only / AI-Driven) */}
      <div className="w-7/12 p-6 overflow-y-auto border-r border-gray-200 bg-white">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Log Customer Complaint</h1>
            <p className="text-xs text-gray-500">API & FDF Quality Assurance Module</p>
          </div>
          <span
            className={`px-3 py-1 text-xs font-semibold rounded-full ${
              status === 'Committed'
                ? 'bg-blue-100 text-blue-700'
                : status === 'Ready to Commit'
                ? 'bg-green-100 text-green-700'
                : 'bg-yellow-100 text-yellow-700'
            }`}
          >
            ● {status}
          </span>
        </div>

        <form className="space-y-6">
          {/* Section 1 */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider">1. Origin & Customer Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Complaint Source</label>
                <input
                  type="text"
                  readOnly
                  value={form.complaintSource || ''}
                  placeholder="Awaiting AI classification..."
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Customer Name</label>
                <input
                  type="text"
                  readOnly
                  value={form.customerName || ''}
                  placeholder="Awaiting AI extraction..."
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider">2. Product & Batch Identification</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Product Name</label>
                <input
                  type="text"
                  readOnly
                  value={form.productName || ''}
                  placeholder="Awaiting AI extraction..."
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Product Strength / Grade</label>
                <input
                  type="text"
                  readOnly
                  value={form.productStrength || ''}
                  placeholder="e.g., 500 mg, IP/BP"
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Batch / Lot Number</label>
                <input
                  type="text"
                  readOnly
                  value={form.batchNumber || ''}
                  placeholder="Awaiting AI extraction..."
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm font-semibold text-blue-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Affected Quantity</label>
                <input
                  type="text"
                  readOnly
                  value={form.affectedQuantity || ''}
                  placeholder="e.g., 12 capsules"
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm font-semibold text-blue-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Manufacturing Date</label>
                <input
                  type="text"
                  readOnly
                  value={form.mfgDate || ''}
                  placeholder="e.g. March 2026"
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Expiry Date</label>
                <input
                  type="text"
                  readOnly
                  value={form.expiryDate || ''}
                  placeholder="e.g. February 2028"
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider">3. Facility & Material Impact</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Originating Site Block</label>
                <input
                  type="text"
                  readOnly
                  value={form.originatingSiteBlock || 'Manufacturing'}
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Impacted Non-Product Materials (NPM)</label>
                <input
                  type="text"
                  readOnly
                  value={form.impactedNonProductMaterials || ''}
                  placeholder="e.g., Primary packaging..."
                  className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
                />
              </div>
            </div>
          </div>

          {/* Section 4 */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider">4. Defect Analysis & Risk Assessment</h2>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Complaint Category</label>
              <input
                type="text"
                readOnly
                value={form.complaintCategory || ''}
                placeholder="e.g., Product Defect - Discoloration"
                className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm font-medium text-gray-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Complaint Description</label>
              <textarea
                readOnly
                value={form.complaintDescription || ''}
                placeholder="AI will synthesize the complaint into a formal QMS description..."
                rows={2}
                className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-sm text-gray-700"
              />
            </div>

            {/* AI Copilot Risk Assessment Card */}
            <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-lg space-y-3">
              <div className="flex items-center space-x-2 text-indigo-900 font-semibold text-xs">
                <Bot size={16} className="text-indigo-600" />
                <span>AI Copilot Risk Assessment</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Severity (Suggested)</label>
                  <input
                    type="text"
                    readOnly
                    value={form.severity || ''}
                    placeholder="Awaiting reasoning..."
                    className="w-full bg-white border border-indigo-200 rounded p-2 text-sm font-bold text-indigo-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Suggested Next Action</label>
                  <input
                    type="text"
                    readOnly
                    value={form.suggestedNextAction || ''}
                    placeholder="Awaiting reasoning..."
                    className="w-full bg-white border border-indigo-200 rounded p-2 text-sm text-indigo-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Initial Risk Assessment</label>
                <input
                  type="text"
                  readOnly
                  value={form.initialRiskAssessment || ''}
                  placeholder="Potential risk summary..."
                  className="w-full bg-white border border-indigo-200 rounded p-2 text-sm text-indigo-900"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCommit}
            disabled={status !== 'Ready to Commit'}
            className="w-full py-3 bg-indigo-700 hover:bg-indigo-800 disabled:bg-gray-300 text-white font-semibold rounded-lg shadow transition flex items-center justify-center space-x-2"
          >
            <CheckCircle size={18} />
            <span>{status === 'Committed' ? 'Committed to QMS Ledger' : 'Commit to QMS Ledger'}</span>
          </button>
        </form>
      </div>

      {/* RIGHT PANEL: AI Copilot Chat */}
      <div className="w-5/12 flex flex-col bg-white">
        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
          <div className="flex items-center space-x-2">
            <Bot className="text-indigo-600" size={20} />
            <h2 className="font-bold text-sm text-gray-800">AIVOA Copilot</h2>
          </div>
          <span className="text-xs text-gray-400">Drop complaint files or paste text below.</span>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs md:max-w-md rounded-lg p-3 text-sm ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-gray-100 text-gray-800 rounded-bl-none border border-gray-200'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 border border-gray-200 p-3 rounded-lg text-xs text-gray-500 animate-pulse">
                AIVOA Copilot is thinking & extracting structured data...
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-2 bg-white border border-gray-300 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500">
            <label htmlFor="file-upload" className="cursor-pointer text-gray-400 hover:text-indigo-600">
              <Paperclip size={18} />
              <input id="file-upload" type="file" accept=".pdf,.txt" className="hidden" onChange={handleFileUpload} />
            </label>
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type a message or paste a complaint..."
              className="flex-1 text-sm focus:outline-none"
            />
            <button onClick={handleSend} className="p-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md">
              <Send size={16} />
            </button>
          </div>
          <p className="text-[10px] text-gray-400 text-center mt-2">POWERED BY LANGGRAPH & GROQ</p>
        </div>
      </div>
    </div>
  );
}