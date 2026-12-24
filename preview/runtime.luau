-- Browser preview: draws the ScreenGuis made by the real scripts.
-- Comes after tests/mock.luau. JavaScript calls the global functions at the bottom.
local Color3 = {
	fromRGB = function(r, g, b) return { r, g, b } end,
	new = function(r, g, b) return { r * 255, g * 255, b * 255 } end,
}
local BLACK = { 0, 0, 0 }
local RECTS = { game = { 0, 0, 1280, 720, 1 }, ui = { 0, 0, 1280, 720, 1 } } -- x, y, width, height, scale
local function rectOf(gui) return if gui.Name == "GameView" or gui.Name == "Debug" then RECTS.game else RECTS.ui end

local baseIndex = meta.__index
function meta.__index(self, key)
	local d = rawget(self, "_d")
	if key == "AbsoluteSize" then
		if d.props.ClassName == "ScreenGui" then local r = rectOf(self) return { X = r[3], Y = r[4] } end
		return { X = d.w or 0, Y = d.h or 0 }
	elseif key == "AbsolutePosition" then
		return { X = d.x or 0, Y = d.y or 0 }
	end
	return baseIndex(self, key)
end

local out, targets = {}, {}
local function emit(...) out[#out + 1] = table.concat({ ... }, "|") end
local function n(v) return string.format("%.2f", v) end
local function rgb(c) return `{math.floor(c[1] + 0.5)},{math.floor(c[2] + 0.5)},{math.floor(c[3] + 0.5)}` end

local function sortedChildren(d)
	local version = #d.children
	if d.sortedCount ~= version then
		local list = {}
		for i, c in d.children do list[i] = { c, rawget(c, "_d").props.ZIndex or 1, i } end
		table.sort(list, function(a, b) if a[2] ~= b[2] then return a[2] < b[2] end return a[3] < b[3] end)
		d.sorted, d.sortedCount, d.extra = {}, version, {}
		for i, item in list do
			local class = rawget(item[1], "_d").props.ClassName
			if class:sub(1, 2) == "UI" then d.extra[class] = item[1] else table.insert(d.sorted, item[1]) end
		end
	end
	return d.sorted, d.extra
end

local function draw(node, px, py, pw, ph, scale, rect)
	local d = rawget(node, "_d")
	local p = d.props
	if p.Visible == false then return end
	local children, extra = sortedChildren(d)
	local pos, size, anchor = p.Position, p.Size, p.AnchorPoint
	local own = if extra.UIScale then scale * (extra.UIScale.Scale or 1) else scale
	local w = if size then size[1] * pw + size[2] * own else 0
	local h = if size then size[3] * ph + size[4] * own else 0
	local x = px + (if pos then pos[1] * pw + pos[2] * scale else 0) - (if anchor then anchor[1] * w else 0)
	local y = py + (if pos then pos[3] * ph + pos[4] * scale else 0) - (if anchor then anchor[2] * h else 0)
	d.x, d.y, d.w, d.h = x, y, w, h
	local onScreen = x < rect[3] and y < rect[4] and x + w > 0 and y + h > 0
	if onScreen then
		local alpha = 1 - (p.BackgroundTransparency or 0)
		local radius = if extra.UICorner then math.min(w, h) / 2 else 0
		local stroke = extra.UIStroke
		if alpha > 0.01 or stroke then
			local c1, c2 = p.BackgroundColor3 or BLACK, nil
			if extra.UIGradient then c1, c2 = extra.UIGradient.Color[1], extra.UIGradient.Color[2] end
			emit("R", n(x), n(y), n(w), n(h), n(radius), n(alpha), rgb(c1), if c2 then rgb(c2) else "",
				if stroke then n(stroke.Thickness * own) else "0", if stroke then rgb(stroke.Color) else "")
		end
		if p.ClassName == "ImageLabel" and p.Image ~= "" and p.ImageRectSize then
			local from, part, tint = p.ImageRectOffset, p.ImageRectSize, p.ImageColor3
			emit("I", p.Image, n(x), n(y), n(w), n(h), n(from[1]), n(from[2]), n(part[1]), n(part[2]), n(1 - (p.ImageTransparency or 0)),
				if tint and tint[1] + tint[2] + tint[3] < 765 then rgb(tint) else "")
		end
		if p.ClassName == "TextLabel" and p.Text and p.Text ~= "" and (p.TextTransparency or 0) < 0.98 then
			local left = p.TextXAlignment == "TextXAlignment.Left"
			emit("T", n(if left then x else x + w / 2), n(y + h / 2), n(p.TextSize * own), n(1 - (p.TextTransparency or 0)),
				rgb(p.TextColor3), if left then "left" else "center", n(1 - (p.TextStrokeTransparency or 1)), if p.Font == "Font.Code" then "code" else "arcade", (p.Text:gsub("|", "/")))
		end
		if p.Active and p.InputBegan then table.insert(targets, { node, x, y, w, h, rect }) end
	end
	for _, child in children do draw(child, x, y, w, h, own, rect) end
end

local playerGui = LOCAL_PLAYER.PlayerGui
local UIS = game:GetService("UserInputService")
local Run = game:GetService("RunService")
LATENCY = 0.04

function Frame(dt)
	NOW += dt
	flush()
	Run.Heartbeat:Fire(dt)
	Run.RenderStepped:Fire(dt)
	table.clear(out)
	table.clear(targets)
	local guis = {}
	for _, gui in rawget(playerGui, "_d").children do table.insert(guis, gui) end
	table.sort(guis, function(a, b) return a.DisplayOrder < b.DisplayOrder end)
	for _, gui in guis do
		if gui.Enabled ~= false then
			local rect = rectOf(gui)
			emit("G", n(rect[1]), n(rect[2]), n(rect[3]), n(rect[4]), n(rect[5]))
			for _, child in sortedChildren(rawget(gui, "_d")) do draw(child, 0, 0, rect[3], rect[4], 1, rect) end
		end
	end
	return table.concat(out, "\n")
end

function Resize(gx, gy, gw, gh, ux, uy, uw, uh, us)
	RECTS.game = { gx, gy, gw, gh, 1 }
	RECTS.ui = { ux, uy, uw, uh, us }
	for _, gui in rawget(playerGui, "_d").children do
		local changed = rawget(gui, "_d").changed.AbsoluteSize
		if changed then changed:Fire() end
	end
end

local function find(x, y)
	for i = #targets, 1, -1 do
		local t = targets[i]
		local r = t[6]
		local lx, ly = (x - r[1]) / r[5], (y - r[2]) / r[5]
		if lx >= t[2] and ly >= t[3] and lx <= t[2] + t[4] and ly <= t[3] + t[5] then return t[1] end
	end
	return nil
end
local function localPoint(x, y) local r = RECTS.ui return { X = (x - r[1]) / r[5], Y = (y - r[2]) / r[5] } end

function Key(name, down)
	local input = { KeyCode = "KeyCode." .. name, UserInputType = "UserInputType.Keyboard" }
	if down then
		UIS.LastInputTypeChanged:Fire("UserInputType.Keyboard")
		UIS.InputBegan:Fire(input, false)
	else
		UIS.InputEnded:Fire(input, false)
	end
end

function Mouse(down, x, y)
	local input = { KeyCode = "KeyCode.Unknown", UserInputType = "UserInputType.MouseButton1", UserInputState = if down then "UserInputState.Begin" else "UserInputState.End", Position = localPoint(x, y) }
	if not down then UIS.InputEnded:Fire(input, false) return end
	local target = find(x, y)
	if target then target.InputBegan:Fire(input) end
	UIS.InputBegan:Fire(input, target ~= nil)
end

local touches = {}
function Touch(id, phase, x, y)
	if phase == "start" then
		UIS.LastInputTypeChanged:Fire("UserInputType.Touch")
		local input = { KeyCode = "KeyCode.Unknown", UserInputType = "UserInputType.Touch", UserInputState = "UserInputState.Begin", Position = localPoint(x, y) }
		touches[id] = input
		local target = find(x, y)
		if target then target.InputBegan:Fire(input) end
		UIS.InputBegan:Fire(input, target ~= nil)
	elseif touches[id] then
		local input = touches[id]
		input.Position = localPoint(x, y)
		if phase == "move" then
			input.UserInputState = "UserInputState.Change"
			UIS.InputChanged:Fire(input, false)
		else
			touches[id] = nil
			input.UserInputState = "UserInputState.End"
			UIS.InputEnded:Fire(input, false)
		end
	end
end

function Blur() UIS.WindowFocusReleased:Fire() end

function Start(touch)
	UIS.TouchEnabled, UIS.KeyboardEnabled = touch, not touch
	require(SHARED.Config.GameConfig).ShowDebug = false
	local AssetConfig = require(SHARED.Config.AssetConfig)
	AssetConfig.Characters, AssetConfig.Scenery = "Characters", "Scenery"
	require(SERVER.ServerMain)
	require(CLIENT.ClientMain)
end
