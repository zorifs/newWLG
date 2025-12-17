import { ChevronRight, ExpandMore } from "@mui/icons-material";
import { Checkbox, FormControlLabel } from "@mui/material";
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { TreeItem, TreeView, treeItemClasses } from "@mui/x-tree-view";
import PropTypes from "prop-types";
import * as React from "react";
import { mainNodes } from "../constants/metaData";

const StyledTreeItemRoot = styled(TreeItem)(({ theme }) => ({
  color: theme.palette.text.secondary,
  [`& .${treeItemClasses.content}`]: {
    color: theme.palette.text.secondary,
    borderTopRightRadius: theme.spacing(2),
    borderBottomRightRadius: theme.spacing(2),
    paddingRight: theme.spacing(1),
    fontWeight: theme.typography.fontWeightMedium,
    "&.Mui-expanded": {
      fontWeight: theme.typography.fontWeightRegular,
    },
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
    "&.Mui-focused, &.Mui-selected, &.Mui-selected.Mui-focused": {
      backgroundColor: `var(--tree-view-bg-color, ${theme.palette.action.selected})`,
      color: "var(--tree-view-color)",
    },
    [`& .${treeItemClasses.label}`]: {
      fontWeight: "inherit",
      color: "inherit",
    },
  },
  [`& .${treeItemClasses.group}`]: {
    marginLeft: 0,
    [`& .${treeItemClasses.content}`]: {
      paddingLeft: theme.spacing(2),
    },
  },
}));

function StyledTreeItem(props) {
  const { bgColor, color, labelText, onChange, checked, ...other } = props;

  return (
    <StyledTreeItemRoot
      label={
        <Box sx={{ display: "flex", alignItems: "center", p: 0, pr: 0 }}>
          <FormControlLabel
            control={<Checkbox onClick={(e) => e.stopPropagation()} />}
            label={
              <Typography
                variant="body2"
                sx={{ fontWeight: "inherit", flexGrow: 1 }}
              >
                {labelText}
              </Typography>
            }
            color="inherit"
            sx={{ mr: 1 }}
            onChange={onChange}
            checked={checked}
          />
        </Box>
      }
      style={{
        "--tree-view-color": color,
        "--tree-view-bg-color": bgColor,
      }}
      {...other}
    />
  );
}

StyledTreeItem.propTypes = {
  bgColor: PropTypes.string,
  color: PropTypes.string,
  labelIcon: PropTypes.elementType.isRequired,
  labelInfo: PropTypes.string,
  labelText: PropTypes.string.isRequired,
};

const MuiTreeView = ({
  treeData = {},
  onChangeCheckBox,
  selectedNodes = [],
}) => {
  const renderTree = (nodes) => (
    <StyledTreeItem
      key={nodes.id}
      nodeId={nodes.id}
      labelText={mainNodes.includes(nodes.id) ? nodes.label : nodes.label}
      onChange={(e) => onChangeCheckBox(e, nodes, mainNodes.includes(nodes.id))}
      checked={selectedNodes.includes(nodes.id)}
    >
      {Array.isArray(nodes.children)
        ? nodes.children.map((node) => renderTree(node))
        : null}
    </StyledTreeItem>
  );

  return (
    <TreeView
      defaultCollapseIcon={<ExpandMore />}
      defaultExpandIcon={<ChevronRight />}
      defaultEndIcon={<Box sx={{ ml: 1.2 }}></Box>}
      sx={{ flexGrow: 1, maxWidth: 400, overflowY: "auto" }}
    >
      {treeData && renderTree(treeData)}
    </TreeView>
  );
};

export default MuiTreeView;
