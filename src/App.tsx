/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  Send, 
  Calendar, 
  User, 
  Clock, 
  ClipboardCheck, 
  AlertTriangle, 
  TrendingUp,
  LayoutGrid,
  Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface SessionData {
  id: number;
  attended: boolean;
  homeworkDone: boolean;
  homeworkAssigned: boolean;
}

interface AuditForm {
  teacherName: string;
  studentName: string;
  sessionNumber: number;
  date: string;
  classTime: string;
  isCorrectPath: boolean;
  arrivalTime: string;
  minutesLate: number;
  onTime: boolean;
  hasHomeworkFromPrev: boolean;
  isHomeworkDone: boolean;
}

// --- Constants ---
const TOTAL_SESSIONS = 40;
const BOT_TOKEN = "8260200134:AAFlf6xMu9DAYAKWDJVoLFczYRRzWVqijnY";
const CHAT_ID = "6789535208";

export default function App() {
  // --- State ---
  const [sessions, setSessions] = useState<SessionData[]>(() => {
    // Initialize 40 sessions
    return Array.from({ length: TOTAL_SESSIONS }, (_, i) => ({
      id: i + 1,
      attended: false,
      homeworkDone: false,
      homeworkAssigned: true, // Defaulting to true as per "roadmap"
    }));
  });

  const [form, setForm] = useState<AuditForm>({
    teacherName: "Thầy Trường",
    studentName: "Mai Hương",
    sessionNumber: 1,
    date: new Date().toISOString().split('T')[0],
    classTime: "18:00",
    isCorrectPath: true,
    arrivalTime: "18:00",
    minutesLate: 0,
    onTime: true,
    hasHomeworkFromPrev: true,
    isHomeworkDone: false,
  });

  const [isSending, setIsSending] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // --- Calculations ---
  const metrics = useMemo(() => {
    const s_t = form.sessionNumber;
    const s_a = sessions.slice(0, s_t).filter(s => s.attended).length;
    
    // H_t: Total homework assigned up to current session
    const h_t = sessions.slice(0, s_t).filter(s => s.homeworkAssigned).length;
    // H_c: Total homework completed up to current session
    const h_c = sessions.slice(0, s_t).filter(s => s.homeworkDone).length;

    // Compliance Rate = ( ((S_a / S_t) * 100) + ((H_c / H_t) * 100) ) / 2
    const s_a_rate = s_t > 0 ? (s_a / s_t) * 100 : 0;
    const h_c_rate = h_t > 0 ? (h_c / h_t) * 100 : 0;
    const complianceRate = (s_a_rate + h_c_rate) / 2;

    let predictedBand = "3.5 - 4.0";
    let status = "🔴 Thất Bại (Failed)";
    let action = "Vi phạm hợp đồng học thuật. Đình chỉ học, yêu cầu làm việc lại với cam kết ban đầu.";
    let statusColor = "text-red-500";
    let bgColor = "bg-red-500/10";
    let borderColor = "border-red-500/20";

    if (complianceRate >= 95) {
      predictedBand = "5.5";
      status = "🟢 An Toàn (On Track)";
      action = "Khen ngợi ngắn gọn. Tiếp tục giữ cường độ.";
      statusColor = "text-emerald-500";
      bgColor = "bg-emerald-500/10";
      borderColor = "border-emerald-500/20";
    } else if (complianceRate >= 85) {
      predictedBand = "5.0";
      status = "🟡 Cảnh Báo (Warning)";
      action = "Em đang trượt mục tiêu 0.5 band. Phải học bù bài tập ngay lập tức.";
      statusColor = "text-yellow-500";
      bgColor = "bg-yellow-500/10";
      borderColor = "border-yellow-500/20";
    } else if (complianceRate >= 75) {
      predictedBand = "4.5";
      status = "🟠 Nguy Hiểm (Critical)";
      action = "Với thái độ này, 15/05 em chỉ được 4.5. Nếu buổi tới không nộp đủ bài, thầy sẽ có biện pháp mạnh.";
      statusColor = "text-orange-500";
      bgColor = "bg-orange-500/10";
      borderColor = "border-orange-500/20";
    }

    return { s_a, s_t, h_c, h_t, s_a_rate, h_c_rate, complianceRate, predictedBand, status, action, statusColor, bgColor, borderColor };
  }, [sessions, form.sessionNumber]);

  // --- Handlers ---
  const updateSessionInGrid = () => {
    setSessions(prev => prev.map(s => {
      if (s.id === form.sessionNumber) {
        return {
          ...s,
          attended: form.onTime || form.minutesLate < 30,
          homeworkDone: form.isHomeworkDone,
        };
      }
      return s;
    }));
    setNotification({ type: 'success', message: `Đã cập nhật dữ liệu Buổi ${form.sessionNumber}` });
    setTimeout(() => setNotification(null), 2000);
  };

  const handleSendReport = async () => {
    setIsSending(true);
    const message = `BÁO CÁO KIỂM TOÁN HỌC THUẬT - BUỔI ${form.sessionNumber}/40
Học sinh: ${form.studentName}
Tỷ lệ đi học: ${metrics.s_a_rate.toFixed(1)}%
Tỷ lệ bài tập: ${metrics.h_c_rate.toFixed(1)}%
TỶ LỆ TUÂN THỦ TỔNG LỰC: ${metrics.complianceRate.toFixed(1)}%
DỰ BÁO ĐIỂM NGÀY 15/05: ${metrics.predictedBand}
TRẠNG THÁI: ${metrics.status}
CHỈ THỊ CHO ${form.studentName.toUpperCase()}: ${metrics.action}`;

    try {
      const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: message,
        }),
      });

      if (response.ok) {
        setNotification({ type: 'success', message: 'Báo cáo đã được gửi thành công!' });
      } else {
        throw new Error('Failed to send');
      }
    } catch (error) {
      setNotification({ type: 'error', message: 'Lỗi khi gửi báo cáo. Vui lòng thử lại.' });
    } finally {
      setIsSending(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const toggleGridSession = (id: number, field: 'attended' | 'homeworkDone') => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, [field]: !s[field] } : s));
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-zinc-800/50 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <TrendingUp className="w-5 h-5 text-black" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight uppercase tracking-widest">
              1A Academic Audit Assistant
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-zinc-800 rounded-full transition-colors">
              <Bell className="w-5 h-5 text-zinc-400" />
            </button>
            <div className="h-8 w-[1px] bg-zinc-800" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                <User className="w-4 h-4 text-zinc-400" />
              </div>
              <span className="text-sm font-medium text-zinc-300">{form.teacherName}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Form & Metrics */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* Prediction Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-6 rounded-2xl border ${metrics.borderColor} ${metrics.bgColor} backdrop-blur-sm space-y-4`}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest opacity-60 mb-1">Dự báo Band Score</p>
                <h2 className={`text-5xl font-black ${metrics.statusColor} tracking-tighter`}>
                  {metrics.predictedBand}
                </h2>
              </div>
              <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${metrics.borderColor} ${metrics.statusColor} bg-black/20`}>
                {metrics.status.split(' ')[0]} {metrics.status.split(' ')[1]}
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="opacity-60">Tỷ lệ tuân thủ tổng lực</span>
                <span className="font-mono font-bold">{metrics.complianceRate.toFixed(1)}%</span>
              </div>
              <div className="h-2 bg-black/40 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.complianceRate}%` }}
                  className={`h-full ${metrics.statusColor.replace('text-', 'bg-')}`}
                />
              </div>
            </div>

            <div className="p-4 bg-black/40 rounded-xl border border-white/5">
              <p className="text-xs font-bold uppercase tracking-widest opacity-40 mb-2">Chỉ thị học thuật</p>
              <p className="text-sm leading-relaxed text-zinc-300 italic">
                "{metrics.action}"
              </p>
            </div>
          </motion.div>

          {/* Daily Audit Form */}
          <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <ClipboardCheck className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold uppercase tracking-widest text-sm">Daily Audit Form</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-50">Tên học sinh</label>
                <input 
                  type="text"
                  value={form.studentName}
                  onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                  placeholder="Nhập tên học sinh"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-50">Thầy giáo giảng dạy</label>
                <input 
                  type="text"
                  value={form.teacherName}
                  onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                  placeholder="Nhập tên thầy giáo"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-50">Buổi số</label>
                <select 
                  value={form.sessionNumber}
                  onChange={(e) => setForm({ ...form, sessionNumber: parseInt(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                >
                  {Array.from({ length: 40 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>Buổi {i + 1}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-50">Ngày học</label>
                <input 
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                <span className="text-sm">Giao bài đúng lộ trình?</span>
                <button 
                  onClick={() => setForm({ ...form, isCorrectPath: !form.isCorrectPath })}
                  className={`w-10 h-5 rounded-full transition-colors relative ${form.isCorrectPath ? 'bg-emerald-500' : 'bg-zinc-800'}`}
                >
                  <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${form.isCorrectPath ? 'left-6' : 'left-1'}`} />
                </button>
              </div>

              <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm flex items-center gap-2">
                    <Clock className="w-4 h-4 text-zinc-500" /> Đi học đúng giờ?
                  </span>
                  <button 
                    onClick={() => setForm({ ...form, onTime: !form.onTime, minutesLate: !form.onTime ? 0 : form.minutesLate })}
                    className={`w-10 h-5 rounded-full transition-colors relative ${form.onTime ? 'bg-emerald-500' : 'bg-zinc-800'}`}
                  >
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${form.onTime ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
                {!form.onTime && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800"
                  >
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest opacity-50">Vào lúc</label>
                      <input 
                        type="time"
                        value={form.arrivalTime}
                        onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest opacity-50">Chậm (phút)</label>
                      <input 
                        type="number"
                        value={form.minutesLate}
                        onChange={(e) => setForm({ ...form, minutesLate: parseInt(e.target.value) || 0 })}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs"
                      />
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Có bài tập buổi trước?</span>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setForm({ ...form, hasHomeworkFromPrev: true })}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${form.hasHomeworkFromPrev ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-500'}`}
                    >
                      CÓ
                    </button>
                    <button 
                      onClick={() => setForm({ ...form, hasHomeworkFromPrev: false, isHomeworkDone: false })}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${!form.hasHomeworkFromPrev ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-500'}`}
                    >
                      KHÔNG
                    </button>
                  </div>
                </div>
                {form.hasHomeworkFromPrev && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center justify-between pt-3 border-t border-zinc-800"
                  >
                    <span className="text-sm text-zinc-400 italic">Đã hoàn thành đủ?</span>
                    <button 
                      onClick={() => setForm({ ...form, isHomeworkDone: !form.isHomeworkDone })}
                      className={`w-10 h-5 rounded-full transition-colors relative ${form.isHomeworkDone ? 'bg-emerald-500' : 'bg-zinc-800'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${form.isHomeworkDone ? 'left-6' : 'left-1'}`} />
                    </button>
                  </motion.div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <button 
                onClick={updateSessionInGrid}
                className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2"
              >
                <LayoutGrid className="w-4 h-4" /> Cập nhật Grid
              </button>
              <button 
                onClick={handleSendReport}
                disabled={isSending}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black rounded-xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                {isSending ? (
                  <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Gửi Báo Cáo
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: 40-Session Grid */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold uppercase tracking-widest text-sm">Academic Roadmap (1-40)</h3>
            </div>
            <div className="flex gap-4 text-[10px] font-bold uppercase tracking-widest opacity-50">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500" /> Đi học
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-blue-500" /> Bài tập
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-8 gap-3">
            {sessions.map((session) => (
              <motion.div 
                key={session.id}
                whileHover={{ scale: 1.05 }}
                className={`aspect-square rounded-xl border bg-zinc-900/30 flex flex-col items-center justify-center gap-2 relative transition-all ${
                  session.id === form.sessionNumber ? 'border-emerald-500 ring-1 ring-emerald-500/50' : 'border-zinc-800'
                }`}
              >
                <span className="text-[10px] font-bold opacity-30 absolute top-1 left-2">{session.id}</span>
                
                <button 
                  onClick={() => toggleGridSession(session.id, 'attended')}
                  className={`transition-all ${session.attended ? 'text-emerald-500' : 'text-zinc-800 hover:text-zinc-700'}`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                </button>
                
                <button 
                  onClick={() => toggleGridSession(session.id, 'homeworkDone')}
                  className={`transition-all ${session.homeworkDone ? 'text-blue-500' : 'text-zinc-800 hover:text-zinc-700'}`}
                >
                  <ClipboardCheck className="w-5 h-5" />
                </button>

                {session.id === form.sessionNumber && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-500 rounded-full" />
                )}
              </motion.div>
            ))}
          </div>

          {/* Quick Stats Summary */}
          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl">
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-1">Đi học</p>
              <p className="text-xl font-black text-emerald-500">{metrics.s_a}<span className="text-xs text-zinc-600 font-normal ml-1">/{metrics.s_t}</span></p>
            </div>
            <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl">
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-1">Bài tập</p>
              <p className="text-xl font-black text-blue-500">{metrics.h_c}<span className="text-xs text-zinc-600 font-normal ml-1">/{metrics.h_t}</span></p>
            </div>
            <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl">
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-1">Tiến độ</p>
              <p className="text-xl font-black text-zinc-300">{((form.sessionNumber/40)*100).toFixed(0)}%</p>
            </div>
          </div>
        </div>
      </main>

      {/* Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-8 right-8 px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 z-[100] border ${
              notification.type === 'success' ? 'bg-emerald-500 text-black border-emerald-400' : 'bg-red-500 text-white border-red-400'
            }`}
          >
            {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            <span className="text-sm font-bold">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-zinc-900 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <p className="text-xs font-bold uppercase tracking-widest opacity-30 mb-2">Academic Audit System v1.0</p>
            <p className="text-sm text-zinc-500">Thiết kế cho {form.teacherName} & {form.studentName}. Deadline: 15/05.</p>
          </div>
          <div className="flex gap-6">
            <button className="text-xs font-bold uppercase tracking-widest opacity-30 hover:opacity-100 transition-opacity">Privacy</button>
            <button className="text-xs font-bold uppercase tracking-widest opacity-30 hover:opacity-100 transition-opacity">Terms</button>
            <button className="text-xs font-bold uppercase tracking-widest opacity-30 hover:opacity-100 transition-opacity">Support</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
