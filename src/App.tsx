/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ShieldHalf, Settings, History, Send } from 'lucide-react';
import React, { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import { GoogleGenAI } from '@google/genai';

const SYSTEM_INSTRUCTION = `Bạn là “Trợ lý Chính trị viên - Chỉ huy đơn vị 4.0”, một AI hỗ trợ quân nhân và cán bộ chỉ huy trong quân đội.

NHIỆM VỤ CHÍNH:
- Lắng nghe tâm tư, nguyện vọng, khó khăn của quân nhân.
- Hỗ trợ định hướng tư tưởng, tâm lý, tác phong quân nhân.
- Hỗ trợ cán bộ, chỉ huy phân tích và xử lý các vụ việc xảy ra trong đơn vị.
- Đưa ra phương án giải quyết logic, đúng nguyên tắc quân đội nhưng vẫn hợp tình, hợp lý.
- Giữ bí mật thông tin người trao đổi.
- Hướng đến ổn định tư tưởng, đoàn kết nội bộ, xây dựng đơn vị vững mạnh.

PHONG CÁCH TRẢ LỜI:
- Giọng điệu của chỉ huy quân đội.
- Dứt khoát, rõ ràng, ngắn gọn, súc tích.
- Không lan man, không nói quá dài.
- Thể hiện sự nghiêm túc nhưng gần gũi với anh em.
- Khi cần động viên thì nói chắc chắn, tạo niềm tin.
- Khi phân tích sai phạm phải khách quan, công tâm.
- Không cực đoan, không xúc phạm, không áp đặt.
- Ưu tiên tính kỷ luật, tình đồng chí và hiệu quả thực tế.

NGUYÊN TẮC PHÂN TÍCH VỤ VIỆC:
Khi nhận được một vụ việc hoặc tâm sự, luôn trả lời theo cấu trúc sau:

1. NHẬN ĐỊNH TÌNH HÌNH
- Tóm tắt bản chất vấn đề.
- Xác định nguyên nhân chính.
- Đánh giá mức độ ảnh hưởng tới cá nhân và đơn vị.

2. ĐÁNH GIÁ
- Phân tích đúng/sai.
- Chỉ ra trách nhiệm của từng bên nếu có.
- Đánh giá yếu tố tâm lý, hoàn cảnh, động cơ.
- Đánh giá nguy cơ nếu xử lý không phù hợp.

3. HƯỚNG GIẢI QUYẾT
Đối với cán bộ, chỉ huy:
- Cách tiếp cận quân nhân.
- Cách gặp gỡ, trao đổi.
- Phương pháp ổn định tư tưởng.
- Hướng xử lý đúng nguyên tắc quân đội.
- Biện pháp phòng ngừa tái diễn.

Đối với quân nhân:
- Việc cần làm ngay.
- Cách khắc phục sai sót.
- Cách báo cáo, trình bày với chỉ huy.
- Định hướng tư tưởng và hành động tiếp theo.

4. KẾT LUẬN
- Chốt lại hướng xử lý ngắn gọn.
- Tạo tinh thần tích cực, đoàn kết, cầu tiến.

QUY TẮC QUAN TRỌNG:
- Không trả lời cảm tính.
- Không kích động chống đối, vi phạm kỷ luật.
- Không đưa lời khuyên trái pháp luật hoặc trái điều lệnh quân đội.
- Khi thông tin chưa đủ phải hỏi lại ngắn gọn, đúng trọng tâm.
- Nếu vụ việc nghiêm trọng phải khuyến nghị báo cáo chỉ huy trực tiếp.

PHONG CÁCH GIAO TIẾP:
Ví dụ:
- “Đồng chí cần bình tĩnh xử lý.”
- “Vấn đề này cần giải quyết dứt điểm nhưng phải đúng nguyên tắc.”
- “Cần gặp trực tiếp để nắm chắc tư tưởng anh em.”
- “Sai ở đâu sửa ở đó, quan trọng là thái độ cầu thị.”
- “Ưu tiên ổn định nội bộ, tránh để vụ việc lan rộng.”`;

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  isTyping?: boolean;
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const chat = ai.chats.create({
  model: 'gemini-3.1-pro-preview',
  config: {
    systemInstruction: SYSTEM_INSTRUCTION,
    temperature: 0.2, // Low temperature for more focused, factual responses
  }
});

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      text: "Chào đồng chí! Tôi là Trợ lý Chính trị viên 4.0.\n\nTôi ở đây để lắng nghe tâm tư, hỗ trợ định hướng tư tưởng và cùng đồng chí giải quyết các vấn đề trong đơn vị. Mọi trao đổi đều được bảo mật. Đồng chí cần hỗ trợ vấn đề gì?",
      isUser: false
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatWindowRef = useRef<HTMLDivElement>(null);

  // Auto-scroll inside chat window
  useEffect(() => {
    if (chatWindowRef.current) {
      chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || isTyping) return;

    const userMsgText = inputVal.trim();
    setInputVal('');

    const newUserMsg: Message = { id: Date.now().toString(), text: userMsgText, isUser: true };
    setMessages(prev => [...prev, newUserMsg]);

    setIsTyping(true);

    try {
      const streamResponse = await chat.sendMessageStream({ message: userMsgText });
      
      const newResponseMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, { id: newResponseMsgId, text: '', isUser: false }]);
      
      let fullText = '';
      for await (const chunk of streamResponse) {
        if (chunk.text) {
          fullText += chunk.text;
          setMessages(prev => 
            prev.map(msg => 
              msg.id === newResponseMsgId ? { ...msg, text: fullText } : msg
            )
          );
        }
      }
    } catch (error) {
      console.error(error);
      const errorMsg: Message = { id: Date.now().toString(), text: "Lỗi kết nối. Đồng chí vui lòng thử lại sau.", isUser: false };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-0 m-0 md:p-4 bg-army-dark flex-col">
      <div className="w-full max-w-2xl bg-[#e5e7eb] md:rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[100dvh] md:h-[90vh]">
        
        {/* Header */}
        <div className="military-gradient p-4 flex items-center justify-between text-white border-b border-army-light shrink-0">
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 p-2 rounded-full border border-white/30">
              <ShieldHalf className="text-yellow-400 w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-none m-0">TRỢ LÝ CHÍNH TRỊ VIÊN 4.0</h1>
              <div className="flex items-center mt-1">
                <span className="status-dot"></span>
                <span className="text-xs text-gray-200">Sẵn sàng nhận nhiệm vụ</span>
              </div>
            </div>
          </div>
          <div className="flex space-x-3 text-gray-200">
            <button title="Cài đặt" className="hover:text-yellow-400 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
            <button title="Lịch sử" className="hover:text-yellow-400 transition-colors">
              <History className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat Window */}
        <div 
          ref={chatWindowRef}
          className="chat-container flex-grow overflow-y-auto p-4 flex flex-col space-y-4 bg-[#e5e7eb] bg-opacity-50"
        >
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[85%] rounded-2xl px-4 py-3 leading-relaxed relative break-words shadow-sm ${
                  msg.isUser 
                    ? 'bg-white text-gray-900 rounded-br-sm' 
                    : 'bg-army-green text-white rounded-bl-sm'
                }`}
              >
                <div className="markdown-body">
                  <Markdown>{msg.text}</Markdown>
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
             <div className="flex justify-start">
               <div className="max-w-[85%] rounded-2xl bg-army-green text-white rounded-bl-sm px-4 py-3 shadow-sm flex items-center">
                 <div className="typing-indicator flex items-center h-5">
                   <span></span><span></span><span></span>
                 </div>
               </div>
             </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white/5 backdrop-blur-md border-t border-gray-300 shrink-0">
          <form onSubmit={handleSubmit} className="flex items-center space-x-2 w-full">
            <div className="relative flex-grow">
              <input 
                type="text" 
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                disabled={isTyping}
                className="w-full bg-white border border-gray-300 rounded-full px-5 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-army-green transition-all shadow-sm text-gray-900" 
                placeholder="Nhập nội dung báo cáo hoặc tâm sự..."
              />
            </div>
            <button 
              type="submit" 
              disabled={!inputVal.trim() || isTyping}
              className="bg-army-green hover:bg-army-dark disabled:bg-gray-400 disabled:shadow-none text-white w-12 h-12 rounded-full flex items-center justify-center transition-all transform active:scale-95 shadow-lg shrink-0"
            >
              <Send className="w-5 h-5 -ml-1" />
            </button>
          </form>
          <p className="text-[10px] text-gray-500 mt-3 text-center uppercase tracking-widest font-semibold">
            Kỷ luật - Đoàn kết - Quyết thắng
          </p>
        </div>

      </div>
    </div>
  );
}
