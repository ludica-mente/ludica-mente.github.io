import {controlText} from "../utils/controlLocale";
import React from 'react';
import type {Locale} from "../utils/locale";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; locale?:Locale },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; locale?:Locale }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ocorreu um erro inesperado no portal.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div lang={this.props.locale||"pt-BR"} className="wrap" style={{ padding: '40px 18px' }}>
          <div className="widget" style={{ background: 'var(--coral-l)' }}>
            <h2>{controlText(this.props.locale||"pt-BR","Ops! Algo saiu do previsto")}</h2>
            <p style={{ marginTop: 8 }}>
              {controlText(this.props.locale||"pt-BR","Não foi possível concluir esta operação. Tente recarregar a página ou voltar ao início.")}
            </p>
            <div className="btns">
              <button
                type="button"
                className="btn coral sm"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                {controlText(this.props.locale||"pt-BR","Tentar novamente")}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
