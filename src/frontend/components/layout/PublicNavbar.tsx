"use client";

import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  IconButton,
  Menu,
  MenuItem,
} from "@mui/material";
import WorkIcon from "@mui/icons-material/Work";
import MenuIcon from "@mui/icons-material/Menu";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";

const navLinks = [
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/faq" },
];

export function PublicNavbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(null);

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "rgba(255,255,255,0.98)",
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid rgba(0,0,0,0.07)",
        color: "#1e293b",
      }}
    >
      <Container maxWidth="xl">
        <Toolbar sx={{ justifyContent: "space-between", py: 0.5 }}>
          {/* Logo */}
          <Box
            sx={{ display: "flex", alignItems: "center", cursor: "pointer", gap: 1 }}
            onClick={() => router.push("/")}
          >
            <WorkIcon sx={{ fontSize: 30, color: "#2563eb" }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b" }}>
              AI Job Match
            </Typography>
          </Box>

          {/* Desktop nav */}
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1 }}>
            {navLinks.map((link) => (
              <Button
                key={link.label}
                onClick={() => router.push(link.href)}
                sx={{
                  color: pathname === link.href ? "#2563eb" : "#475569",
                  fontWeight: pathname === link.href ? 700 : 500,
                  "&:hover": { color: "#2563eb" },
                }}
              >
                {link.label}
              </Button>
            ))}
          </Box>

          {/* Desktop CTA */}
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1.5 }}>
            <Button
              variant="outlined"
              onClick={() => router.push("/login")}
              sx={{ borderColor: "#2563eb", color: "#2563eb", fontWeight: 600 }}
            >
              Sign In
            </Button>
            <Button
              variant="contained"
              onClick={() => router.push("/register")}
              sx={{ bgcolor: "#2563eb", fontWeight: 600, "&:hover": { bgcolor: "#1d4ed8" } }}
            >
              Get Started
            </Button>
          </Box>

          {/* Mobile: back + hamburger */}
          <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", gap: 0.5 }}>
            <IconButton
              size="small"
              onClick={() => router.back()}
              sx={{ color: "#475569" }}
              aria-label="Go back"
            >
              <ArrowBackIcon />
            </IconButton>
            <IconButton
              onClick={(e) => setMobileMenuAnchor(e.currentTarget)}
              sx={{ color: "#475569" }}
              aria-label="Menu"
            >
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </Container>

      {/* Mobile Menu */}
      <Menu
        anchorEl={mobileMenuAnchor}
        open={Boolean(mobileMenuAnchor)}
        onClose={() => setMobileMenuAnchor(null)}
        slotProps={{ paper: { sx: { mt: 1, minWidth: 200 } } }}
      >
        {navLinks.map((link) => (
          <MenuItem
            key={link.label}
            onClick={() => { router.push(link.href); setMobileMenuAnchor(null); }}
            sx={{ fontWeight: pathname === link.href ? 700 : 400 }}
          >
            {link.label}
          </MenuItem>
        ))}
        <MenuItem divider />
        <MenuItem onClick={() => { router.push("/login"); setMobileMenuAnchor(null); }}>
          Sign In
        </MenuItem>
        <MenuItem onClick={() => { router.push("/register"); setMobileMenuAnchor(null); }}>
          Get Started
        </MenuItem>
      </Menu>
    </AppBar>
  );
}
