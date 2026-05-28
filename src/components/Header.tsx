import React from 'react';

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

const Header: React.FC<HeaderProps> = ({
  title = 'Make This Clear',
  subtitle = 'Transform any text into a clearer, more understandable version using AI',
}) => {
  return (
    <header className="mb-10">
      <div className="text-center">
        <div className="inline-flex flex-col items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-500">
            Workspace
          </p>
          <h1
            className="inline-flex flex-wrap items-center justify-center gap-x-2 text-3xl font-semibold tracking-tight text-blue-600 sm:text-4xl"
            style={{
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 600,
            }}
          >
            {title}
          </h1>
        </div>
        {subtitle && (
          <p className="mx-auto mt-4 max-w-2xl text-base text-gray-600 sm:text-lg">
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
};

export default Header;
