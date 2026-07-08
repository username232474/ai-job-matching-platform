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
        bgcolor: "white",
        borderBottom: "1px solid #E7E5E4",
        color: "#292524",
      }}
    >
      <Container maxWidth="xl">
        <Toolbar sx={{ justifyContent: "space-between", py: 0.5 }}>
          {/* Logo */}
          <Box
            sx={{ display: "flex", alignItems: "center", cursor: "pointer", gap: 1 }}
            onClick={() => router.push("/")}
          >
            <WorkIcon sx={{ fontSize: 30, color: "#1B4FDB" }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: "#1C1917" }}>
              TalentIQ
            </Typography>
          </Box>

          {/* Desktop nav */}
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1 }}>
            {navLinks.map((link) => (
              <Button
                key={link.label}
                onClick={() => router.push(link.href)}
                sx={{
                  color: pathname === link.href ? "#1B4FDB" : "#44403C",
                  fontWeight: pathname === link.href ? 700 : 500,
                  "&:hover": { color: "#1B4FDB", bgcolor: "transparent" },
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
              sx={{ borderColor: "#1B4FDB", color: "#1B4FDB", fontWeight: 600 }}
            >
              Sign In
            </Button>
            <Button
              variant="contained"
              onClick={() => router.push("/register")}
              sx={{ fontWeight: 600 }}
            >
              Get Started
            </Button>
          </Box>

          {/* Mobile: back + hamburger */}
          <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", gap: 0.5 }}>
            <IconButton
              size="small"
              onClick={() => router.back()}
              sx={{ color: "#44403C" }}
              aria-label="Go back"
            >
              <ArrowBackIcon />
            </IconButton>
            <IconButton
              onClick={(e) => setMobileMenuAnchor(e.currentTarget)}
              sx={{ color: "#44403C" }}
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
