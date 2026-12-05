import { createTheme } from '@mui/material/styles';

export const colores = {
  indigo: '#253653',
  verde: '#285544',
  ocre: '#D4A24C',
  papel: '#FAF7EF',
  arena: '#EFE9D8',
  tinta: '#222821',
};

const titulos = 'Georgia, Cambria, serif';
export const temaFeria = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: colores.indigo, contrastText: colores.papel },
    secondary: { main: colores.verde, contrastText: colores.papel },
    background: { default: colores.papel, paper: '#FFFCF6' },
    text: { primary: colores.tinta, secondary: '#4F574B' },
    divider: '#DAD3C0',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'system-ui, "Segoe UI", sans-serif',
    h1: { fontFamily: titulos, fontSize: 'clamp(2.45rem, 5.4vw, 4.5rem)', fontWeight: 600, lineHeight: 0.99, letterSpacing: '-0.048em' },
    h2: { fontFamily: titulos, fontSize: 'clamp(1.85rem, 3.7vw, 2.85rem)', fontWeight: 600, lineHeight: 1.08, letterSpacing: '-0.035em' },
    h3: { fontSize: '1.135rem', fontWeight: 700, lineHeight: 1.24 },
    h6: { fontSize: '1.075rem', fontWeight: 700, lineHeight: 1.3 },
    button: { fontWeight: 700, textTransform: 'none' },
  },
  components: {
    MuiContainer: { defaultProps: { maxWidth: 'lg' } },
    MuiButton: {
      defaultProps: { disableElevation: true, disableRipple: true },
      styleOverrides: { root: { minHeight: 44 } },
    },
    MuiTextField: {
      styleOverrides: { root: { '& .MuiOutlinedInput-root': { minHeight: 44 } } },
    },
    MuiCssBaseline: {
      styleOverrides: {
        ':focus-visible, .Mui-focusVisible': { outline: `2px solid ${colores.verde}`, outlineOffset: 3 },
        '::selection': { backgroundColor: colores.ocre, color: colores.tinta },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' },
        },
      },
    },
  },
});
