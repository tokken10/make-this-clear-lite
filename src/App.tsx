import { useCallback, useRef } from 'react';
import Header from './components/Header';
import InputForm from './components/InputForm';
import OutputPanel from './components/OutputPanel';
import { SidebarProvider } from './contexts/SidebarContext';
import { CLARIFY_FEATURE } from './lib/features';
import { useClarifyWorkflow } from './hooks/useClarifyWorkflow';

const OpenSourceSidebar = () => (
  <>
    <aside className="fixed inset-y-0 left-0 z-40 hidden overflow-hidden bg-blue-50/80 shadow-xl backdrop-blur-md lg:relative lg:flex lg:h-screen lg:w-20 lg:flex-shrink-0 lg:justify-center lg:border-r lg:border-blue-100 lg:shadow-none">
      <div className="hidden h-full flex-col items-center justify-between py-6 lg:flex">
        <div className="flex flex-col items-center gap-4">
          <a
            href="https://makethisclear.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow"
            aria-label="Open MakeThisClear.com"
          >
            <img
              src="/mtc-logo.png"
              alt="Make This Clear logo"
              className="h-10 w-10 rounded-2xl object-contain"
              loading="lazy"
            />
          </a>
        </div>
        <div />
      </div>
    </aside>

    <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-100 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
      <a
        href="https://makethisclear.com"
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow"
        aria-label="Open MakeThisClear.com"
      >
        <img
          src="/mtc-logo.png"
          alt="Make This Clear logo"
          className="h-8 w-8 rounded-2xl object-contain"
          loading="lazy"
        />
      </a>
    </div>
  </>
);

function App() {
  const outputPanelRef = useRef<HTMLDivElement>(null);
  const {
    inputValue,
    outputText,
    error,
    errorCode,
    requestId,
    isLoading,
    lastInput,
    lastTone,
    responseHistory,
    shouldShowOutputPanel,
    setInputValue,
    submit,
    retry,
    regenerate,
    clear,
    dismissOutput,
  } = useClarifyWorkflow({
    defaultTone: CLARIFY_FEATURE.defaultTone,
  });

  const scrollOutputIntoView = useCallback(() => {
    requestAnimationFrame(() => {
      outputPanelRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }, []);

  const handleFormSubmit = useCallback(
    async (text: string, tone: string) => {
      const didSucceed = await submit(text, tone);

      if (didSucceed) {
        scrollOutputIntoView();
      }
    },
    [scrollOutputIntoView, submit],
  );

  const handleRetry = useCallback(async () => {
    const didSucceed = await retry();

    if (didSucceed) {
      scrollOutputIntoView();
    }
  }, [retry, scrollOutputIntoView]);

  const handleRegenerate = useCallback(
    async (count: number) => {
      const didSucceed = await regenerate(count);

      if (didSucceed) {
        scrollOutputIntoView();
      }
    },
    [regenerate, scrollOutputIntoView],
  );

  const layoutClasses = [
    'flex',
    'flex-col',
    'transition-all',
    'duration-500',
    'ease-in-out',
    shouldShowOutputPanel ? 'gap-6' : 'gap-0',
  ].join(' ');

  const inputWrapperClasses = [
    'w-full',
    'transition-all',
    'duration-500',
    'ease-in-out',
    shouldShowOutputPanel ? 'max-w-3xl mx-auto' : 'max-w-2xl mx-auto',
  ].join(' ');

  const outputWrapperClasses = [
    'w-full',
    'transition-all',
    'duration-500',
    'ease-in-out',
    shouldShowOutputPanel
      ? 'opacity-100 translate-y-0 pointer-events-auto max-w-3xl mx-auto'
      : 'opacity-0 -translate-y-3 pointer-events-none max-h-0 overflow-hidden max-w-3xl mx-auto',
  ].join(' ');

  return (
    <SidebarProvider
      value={{
        isSidebarOpen: false,
        isSidebarCollapsed: true,
        dismissSidebar: () => {},
      }}
    >
      <div className="min-h-screen bg-gray-50 lg:fixed lg:inset-0 lg:flex lg:overflow-hidden">
        <OpenSourceSidebar />
        <main className="flex-1 lg:ml-0 lg:h-full lg:min-h-0 lg:overflow-y-auto">
          <div className="bg-gray-50 py-8">
            <div className="mx-auto max-w-5xl px-4">
              <Header
                title={CLARIFY_FEATURE.title}
                subtitle={CLARIFY_FEATURE.subtitle}
              />

              <div className={layoutClasses}>
                <div className={inputWrapperClasses}>
                  <div className="mb-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                    <InputForm
                      onSubmit={handleFormSubmit}
                      isLoading={isLoading}
                      onClear={clear}
                      inputLabel={CLARIFY_FEATURE.inputLabel}
                      placeholder={CLARIFY_FEATURE.placeholder}
                      buttonText={CLARIFY_FEATURE.buttonText}
                      loadingText={CLARIFY_FEATURE.loadingText}
                      showToneSelector
                      initialTone={lastTone}
                      initialValue={inputValue}
                      onInputChange={setInputValue}
                      showClearButton={shouldShowOutputPanel}
                    />
                  </div>

                  <div ref={outputPanelRef} className={outputWrapperClasses}>
                    <OutputPanel
                      outputText={outputText}
                      originalText={lastInput}
                      error={error}
                      errorCode={errorCode}
                      requestId={requestId}
                      isLoading={isLoading}
                      responseHistory={responseHistory}
                      outputTitle={CLARIFY_FEATURE.outputTitle}
                      errorHeading={CLARIFY_FEATURE.errorHeading}
                      onRetry={lastInput ? () => void handleRetry() : undefined}
                      onRegenerate={
                        lastInput
                          ? (count) => {
                              void handleRegenerate(count);
                            }
                          : undefined
                      }
                      onDismiss={dismissOutput}
                      isVisible={shouldShowOutputPanel}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}

export default App;
