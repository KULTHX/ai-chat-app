import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { APP_LOGO, APP_TITLE, getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { MessageCircle, LogOut } from "lucide-react";

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* رأس الصفحة */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {APP_LOGO && <img src={APP_LOGO} alt="Logo" className="h-8 w-8" />}
            <h1 className="text-2xl font-bold text-gray-900">{APP_TITLE}</h1>
          </div>
          {isAuthenticated && (
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">مرحباً، {user?.name}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="gap-2"
              >
                <LogOut size={16} />
                تسجيل الخروج
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <main className="max-w-6xl mx-auto px-4 py-20">
        {isAuthenticated ? (
          <div className="text-center">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">
              مرحباً بك في تطبيق الدردشة الذكي
            </h2>
            <p className="text-xl text-gray-600 mb-12">
              تحدث مع مساعد ذكي يعتمد على تقنية Gemini AI
            </p>
            <Button
              size="lg"
              onClick={() => setLocation("/chat")}
              className="gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg"
            >
              <MessageCircle size={24} />
              ابدأ الدردشة الآن
            </Button>
          </div>
        ) : (
          <div className="text-center">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">
              مرحباً بك في تطبيق الدردشة الذكي
            </h2>
            <p className="text-xl text-gray-600 mb-12">
              سجل الدخول لبدء محادثة مع مساعد ذكي يعتمد على تقنية Gemini AI
            </p>
            <Button
              size="lg"
              onClick={() => window.location.href = getLoginUrl()}
              className="gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg"
            >
              تسجيل الدخول
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

