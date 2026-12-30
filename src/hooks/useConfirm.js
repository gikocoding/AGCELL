import { useState, useCallback } from "react";

export function useConfirm() {
  const [state, setState] = useState({
    open: false,
    title: "",
    message: "",
    variant: "default",
    confirmLabel: "Konfirmasi",
    cancelLabel: "Batal",
    input: null,
    initialValue: "",
    resolve: null,
  });

  const confirm = useCallback(
    ({
      title,
      message,
      variant = "default",
      confirmLabel = "Konfirmasi",
      cancelLabel = "Batal",
      input = null,
      initialValue = "",
    }) => {
      return new Promise((resolve) => {
        setState({
          open: true,
          title,
          message,
          variant,
          confirmLabel,
          cancelLabel,
          input,
          initialValue,
          resolve,
        });
      });
    },
    []
  );

  const handleConfirm = useCallback(
    (value) => {
      if (state.resolve) state.resolve(state.input ? value : true);
      setState((s) => ({ ...s, open: false }));
    },
    [state.resolve, state.input]
  );

  const handleCancel = useCallback(() => {
    if (state.resolve) state.resolve(null);
    setState((s) => ({ ...s, open: false }));
  }, [state.resolve]);

  return {
    confirm,
    confirmState: state,
    handleConfirm,
    handleCancel,
  };
}
