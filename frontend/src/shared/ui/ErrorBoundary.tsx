import { Component, type ErrorInfo, type ReactNode } from 'react';
import buttonStyles from './Button.module.css';
import panelStyles from './Panel.module.css';

interface ErrorBoundaryProps {
  children: ReactNode;
  inline?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Непредвиденная ошибка интерфейса.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Wordframe ErrorBoundary]', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.hash = '#practice';
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const panel = (
        <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${panelStyles.loadingBox}`}>
          <h2>Что-то пошло не так</h2>
          <p className={panelStyles.desc}>{this.state.message}</p>
          <div className={panelStyles.finishActions}>
            <button type="button" className={buttonStyles.primary} onClick={this.handleReload}>
              Вернуться к тренировке
            </button>
          </div>
        </div>
      );
      return this.props.inline ? panel : <main className="wf-main">{panel}</main>;
    }
    return this.props.children;
  }
}
