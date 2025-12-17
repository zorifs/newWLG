import { Box, Button, Container, Paper, Typography } from "@mui/material";
import React, { useMemo, useState } from "react";
import Iconify from "../../../components/Iconify";
import Loader from "../../../components/Loader";
import Page from "../../../components/Page";
import useMetaData from "../../../hooks/useMetaData";
import useSettings from "../../../hooks/useSettings";
import { MainMenuTreeView } from "../../../sections/dashboard/menu";
import AddOrUpdateMenuModal from "../../../sections/dashboard/menu/common/AddOrUpdateMenuModal";
import { apiRouter } from "../../../services/apis";
import { convertData } from "../../../utils/helper";

const MainMenu = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { themeStretch } = useSettings();
  const [menus, isLoading, fetchMenus] = useMetaData(
    apiRouter.GET_MENUS,
    {},
    false,
    false,
    false,
    true
  );

  const renderAddModal = useMemo(
    () => (
      <AddOrUpdateMenuModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        isEdit={false}
        editData={null}
        handleAfterAddOrEdit={fetchMenus}
        apiRoute={apiRouter.ADD_MENU}
        menus={menus}
      />
    ),
    [isAddModalOpen, convertData, menus]
  );

  return (
    <Page title="Main Menu">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            paddingBottom={1}
          >
            <Typography gutterBottom variant="h6" color="primary">
              Main Menu
            </Typography>

            <Button
              variant="contained"
              startIcon={<Iconify icon="eva:plus-fill" />}
              onClick={() => setIsAddModalOpen(true)}
            >
              Add Menu
            </Button>
          </Box>
          {renderAddModal}
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          {isLoading ? (
            <Loader />
          ) : (
            menus && (
              <MainMenuTreeView
                menus={convertData(menus)}
                fetchMenus={fetchMenus}
                rawMenus={menus}
              />
            )
          )}
        </Paper>
      </Container>
    </Page>
  );
};

export default MainMenu;
