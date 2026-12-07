import { HashRouter, Routes, Route } from "react-router-dom";
import { Theme } from "@radix-ui/themes";
import SetupWizard from "./pages/SetupWizard";
import ChatWindow from "./pages/ChatWindow";
import NotFound from "./pages/NotFound";
import ErrorBoundary from "./components/shared/ErrorBoundary";

/**
 * 应用根：DNDL 2.0 的 DREAM 产品层由根元素 data-product 激活，
 * 表达轴由 data-expression 激活；品牌 token 不在产品内改动。
 */
export default function App() {
  return (
    <ErrorBoundary>
      <Theme
        accentColor="crimson"
        grayColor="mauve"
        radius="none"
        scaling="100%"
        appearance="dark"
      >
        <HashRouter>
          <Routes>
            <Route path="/setup" element={<SetupWizard />} />
            <Route path="/chat" element={<ChatWindow />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </HashRouter>
      </Theme>
    </ErrorBoundary>
  );
}
