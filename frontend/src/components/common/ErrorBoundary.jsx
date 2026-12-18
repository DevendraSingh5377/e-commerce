import React from "react";
import { Link } from "react-router-dom";
import "./ErrorBoundary.css";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidUpdate(prevProps) {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ hasError: false, error: null });
    }
  }

  componentDidCatch(error, errorInfo) {
    if (typeof this.props.onError === "function") {
      this.props.onError(error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <section className="error-boundary-card" role="alert">
          <span className="eb-badge">Something went wrong</span>
          <h2>{this.props.title || "We hit an unexpected issue"}</h2>
          <p>
            {this.state.error?.message ||
              "Please try reloading this section or head back to the store."}
          </p>
          <div className="eb-actions">
            <button type="button" onClick={this.handleReset} className="eb-retry">
              Try Again
            </button>
            <Link to="/" className="eb-home" onClick={this.handleReset}>
              Go Home
            </Link>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
