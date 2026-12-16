import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("[aurelia:boundary]", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="page-content subpage">
          <section className="page-hero not-found-hero">
            <span className="eyebrow gold">Something went wrong</span>
            <h1 className="page-title">We encountered an <em>unexpected interruption.</em></h1>
            <p className="page-lede">Please refresh the page or return to the Aurelia Estates homepage.</p>
            <div className="banner-cta-actions">
              <button
                type="button"
                className="btn-gold"
                onClick={() => window.location.assign("/")}
              >
                Return Home <i className="fa-solid fa-arrow-right" />
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </button>
            </div>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
