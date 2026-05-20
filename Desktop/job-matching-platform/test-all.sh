#!/bin/bash

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   Testing Day 1-8 Functionality${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Clean up old cookies
rm -f cookies.txt

# Test credentials
EMAIL="testuser_$(date +%s)@example.com"
PASSWORD="password123"
NAME="Test User"

echo -e "${YELLOW}Test Account:${NC} $EMAIL\n"

# ============================================
# DAY 3-5: AUTHENTICATION TESTS
# ============================================
echo -e "${BLUE}📋 DAY 3-5: Authentication Tests${NC}\n"

# Test 1: Register
echo -e "${YELLOW}Test 1: User Registration${NC}"
REGISTER_RESPONSE=$(curl -s -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$NAME\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"role\":\"job_seeker\"}")

if echo "$REGISTER_RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Registration successful${NC}"
    USER_ID=$(echo "$REGISTER_RESPONSE" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
else
    echo -e "${RED}✗ Registration failed${NC}"
    echo "$REGISTER_RESPONSE"
fi
echo ""

# Test 2: Login and get token
echo -e "${YELLOW}Test 2: User Login (Getting Token)${NC}"
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" \
  -c cookies.txt)

if echo "$LOGIN_RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Login successful - Token saved to cookies.txt${NC}"
    
    # Extract token for display
    TOKEN=$(grep auth_token cookies.txt | awk '{print $7}')
    echo -e "   Token: ${TOKEN:0:50}..."
else
    echo -e "${RED}✗ Login failed${NC}"
    echo "$LOGIN_RESPONSE"
fi
echo ""

# Test 3: Get current user
echo -e "${YELLOW}Test 3: Get Current User (Verify Token)${NC}"
ME_RESPONSE=$(curl -s -X GET http://localhost:3000/api/auth/me -b cookies.txt)

if echo "$ME_RESPONSE" | grep -q "user"; then
    echo -e "${GREEN}✓ Token is valid${NC}"
    echo "$ME_RESPONSE" | grep -o '"name":"[^"]*"'
else
    echo -e "${RED}✗ Token invalid${NC}"
fi
echo ""

# ============================================
# DAY 6-8: PROFILE TESTS
# ============================================
echo -e "${BLUE}📋 DAY 6-8: Profile Tests${NC}\n"

# Test 4: Get Profile
echo -e "${YELLOW}Test 4: Fetch Profile (GET /api/profile)${NC}"
PROFILE_RESPONSE=$(curl -s -X GET http://localhost:3000/api/profile -b cookies.txt)

if echo "$PROFILE_RESPONSE" | grep -q "user"; then
    echo -e "${GREEN}✓ Profile fetched successfully${NC}"
else
    echo -e "${RED}✗ Failed to fetch profile${NC}"
fi
echo ""

# Test 5: Update Profile
echo -e "${YELLOW}Test 5: Update Profile (PUT /api/profile)${NC}"
UPDATE_RESPONSE=$(curl -s -X PUT http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"bio":"Experienced developer","location":"Ethiopia"}')

if echo "$UPDATE_RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Profile updated successfully${NC}"
else
    echo -e "${RED}✗ Failed to update profile${NC}"
fi
echo ""

# Test 6: Get All Available Skills
echo -e "${YELLOW}Test 6: Get All Skills (GET /api/skills)${NC}"
SKILLS_RESPONSE=$(curl -s -X GET http://localhost:3000/api/skills -b cookies.txt)
SKILLS_COUNT=$(echo "$SKILLS_RESPONSE" | grep -o '"name"' | wc -l)

echo -e "${GREEN}✓ Found $SKILLS_COUNT available skills${NC}"
echo ""

# Test 7: Add Skill
echo -e "${YELLOW}Test 7: Add Skill (POST /api/skills)${NC}"
ADD_SKILL_RESPONSE=$(curl -s -X POST http://localhost:3000/api/skills \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"skillName":"React","proficiency":"expert","yearsOfExperience":3}')

if echo "$ADD_SKILL_RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Skill 'React' added successfully${NC}"
else
    echo -e "${RED}✗ Failed to add skill${NC}"
fi
echo ""

# Test 8: Add Another Skill
echo -e "${YELLOW}Test 8: Add Another Skill (POST /api/skills)${NC}"
ADD_SKILL2_RESPONSE=$(curl -s -X POST http://localhost:3000/api/skills \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"skillName":"TypeScript","proficiency":"intermediate","yearsOfExperience":2}')

if echo "$ADD_SKILL2_RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Skill 'TypeScript' added successfully${NC}"
else
    echo -e "${RED}✗ Failed to add skill${NC}"
fi
echo ""

# Test 9: Add Work Experience
echo -e "${YELLOW}Test 9: Add Work Experience (POST /api/experience)${NC}"
ADD_EXP_RESPONSE=$(curl -s -X POST http://localhost:3000/api/experience \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "company":"Tech Company Inc",
    "position":"Frontend Developer",
    "location":"Remote",
    "startDate":"2022-01-01",
    "endDate":null,
    "current":true,
    "description":"Building React applications"
  }')

if echo "$ADD_EXP_RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Work experience added successfully${NC}"
else
    echo -e "${RED}✗ Failed to add experience${NC}"
fi
echo ""

# Test 10: Get Updated Profile (with all data)
echo -e "${YELLOW}Test 10: Get Complete Profile (Verify all data)${NC}"
FINAL_PROFILE=$(curl -s -X GET http://localhost:3000/api/profile -b cookies.txt)

if echo "$FINAL_PROFILE" | grep -q "React"; then
    echo -e "${GREEN}✓ Profile shows React skill${NC}"
fi

if echo "$FINAL_PROFILE" | grep -q "TypeScript"; then
    echo -e "${GREEN}✓ Profile shows TypeScript skill${NC}"
fi

if echo "$FINAL_PROFILE" | grep -q "Tech Company Inc"; then
    echo -e "${GREEN}✓ Profile shows work experience${NC}"
fi
echo ""

# Test 11: Database Verification
echo -e "${YELLOW}Test 11: Verify data in database${NC}"
echo -e "   Run these queries in Neon SQL Editor:"
echo -e "   ${BLUE}SELECT * FROM users WHERE email = '$EMAIL';${NC}"
echo -e "   ${BLUE}SELECT * FROM user_skills WHERE user_id = $USER_ID;${NC}"
echo -e "   ${BLUE}SELECT * FROM work_experiences WHERE user_id = $USER_ID;${NC}"
echo ""

# ============================================
# SUMMARY
# ============================================
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}✅ All tests completed!${NC}"
echo -e "${BLUE}========================================${NC}\n"

echo -e "📝 Test Account Credentials:"
echo -e "   Email: $EMAIL"
echo -e "   Password: $PASSWORD"
echo -e "   User ID: $USER_ID"
echo -e "   Token saved in: cookies.txt\n"

echo -e "🔗 Browser Testing:"
echo -e "   Login: http://localhost:3000/login"
echo -e "   Dashboard: http://localhost:3000/dashboard"
echo -e "   Profile: http://localhost:3000/profile\n"

