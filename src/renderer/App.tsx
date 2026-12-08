import { HashRouter, Routes, Route } from "react-router-dom";
import { Theme } from "@radix-ui/themes";
import SetupWizard from "./pages/SetupWizard";
import ChatWindow from "./pages/ChatWindow";
import NotFound from "./pages/NotFound";
import ErrorBoundary from "./components/shared/ErrorBoundary";

/** 应用根：DNDL 3.0 纸面是默认主题，Radix 只承担可访问性原语。 */
export default function App() {
  return (
    <ErrorBoundary>
      <Theme accentColor="teal" grayColor="sand" radius="none" scaling="100%" appearance="light">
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
