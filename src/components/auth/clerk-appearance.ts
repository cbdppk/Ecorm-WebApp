export const storefrontClerkAppearance = {
  elements: {
    rootBox: "w-full text-[var(--text-primary)]",
    cardBox: "w-full shadow-none",
    card: "w-full border border-[var(--border-base)] bg-[var(--surface-elevated)] shadow-[0_24px_60px_-32px_rgba(15,23,42,0.45)]",
    main: "gap-6",
    footer: "bg-transparent",
    footerAction: "bg-transparent",
    headerTitle: "text-[var(--text-primary)]",
    headerSubtitle: "text-[var(--text-secondary)]",
    socialButtonsBlockButton:
      "border border-[var(--border-base)] bg-[var(--surface-muted)] text-[var(--text-primary)] shadow-none hover:bg-[var(--surface-strong)] hover:border-[var(--border-strong)]",
    socialButtonsBlockButtonText: "text-[var(--text-primary)]",
    dividerLine: "bg-[var(--border-base)]",
    dividerText: "bg-[var(--surface-elevated)] text-[var(--text-faint)]",
    formFieldLabel: "text-[var(--text-secondary)]",
    formFieldInput:
      "border border-[var(--border-base)] bg-[var(--surface-muted)] text-[var(--text-primary)] shadow-none placeholder:text-[var(--text-faint)] focus:border-amber-400/50 focus:bg-[var(--surface-elevated)]",
    formFieldInputShowPasswordButton: "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
    formFieldErrorText: "text-red-400",
    formFieldHintText: "text-[var(--text-faint)]",
    formFieldSuccessText: "text-emerald-400",
    otpCodeField: "space-y-4",
    otpCodeFieldInputContainer: "w-full",
    otpCodeFieldInputs: "grid w-full grid-cols-6 gap-2.5 sm:gap-3",
    otpCodeFieldInput:
      "flex h-13 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--text-primary)] text-lg font-black shadow-none",
    formButtonPrimary:
      "bg-amber-400 text-zinc-950 shadow-none hover:bg-amber-300 focus-visible:ring-2 focus-visible:ring-amber-400/30",
    footerActionText: "text-[var(--text-muted)]",
    footerActionLink: "font-semibold text-amber-400 hover:text-amber-300",
    userButtonTrigger:
      "rounded-full border border-[var(--border-base)] bg-[var(--surface-muted)] shadow-none hover:border-[var(--border-strong)] hover:bg-[var(--surface-strong)]",
    userButtonPopoverCard:
      "border border-[var(--border-base)] bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[0_24px_60px_-32px_rgba(15,23,42,0.45)]",
    userButtonPopoverMain: "bg-transparent",
    userButtonPopoverActionButton:
      "bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]",
    userButtonPopoverFooter: "border-t border-[var(--border-base)] bg-transparent",
    userPreview: "bg-transparent",
    identityPreview: "rounded-2xl border border-[var(--border-base)] bg-[var(--surface-muted)] px-4 py-3",
    identityPreviewText: "font-medium text-[var(--text-primary)]",
    identityPreviewEditButton: "text-amber-400 hover:text-amber-300",
    alert: "border border-[var(--border-base)] bg-[var(--surface-muted)]",
    alertText: "text-[var(--text-secondary)]",
    formResendCodeLink: "font-semibold text-amber-400 opacity-100 hover:text-amber-300",
    menuList:
      "border border-[var(--border-base)] bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[0_24px_60px_-32px_rgba(15,23,42,0.45)]",
    menuItem: "text-[var(--text-primary)] hover:bg-[var(--surface-muted)]",
    modalBackdrop: "bg-black/55 backdrop-blur-sm",
    modalContent:
      "border border-[var(--border-base)] bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[0_24px_60px_-32px_rgba(15,23,42,0.45)]",
    profilePage: "bg-transparent",
    profileSection: "border border-[var(--border-base)] bg-[var(--surface-elevated)]",
    profileSectionTitleText: "text-[var(--text-primary)]",
    profileSectionSubtitleText: "text-[var(--text-muted)]",
    profileSectionContent: "bg-transparent",
    profileSectionPrimaryButton:
      "border border-[var(--border-base)] bg-[var(--surface-muted)] text-[var(--text-primary)] shadow-none hover:bg-[var(--surface-strong)] hover:border-[var(--border-strong)]",
    navbar: "bg-[var(--surface-elevated)]",
    navbarButton:
      "text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]",
    navbarButtonText: "text-current",
    navbarMobileMenuButton:
      "border border-[var(--border-base)] bg-[var(--surface-muted)] text-[var(--text-primary)] hover:bg-[var(--surface-strong)]",
    pageScrollBox: "bg-transparent",
    page: "bg-transparent"
  }
} as const;
